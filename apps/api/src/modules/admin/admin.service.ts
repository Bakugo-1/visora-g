import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { AdminInvitationStatus, MaterialStatus, ReportStatus, RoleName } from "@prisma/client";
import { PrismaService } from "../../common/prisma.service";
import { createHash, randomBytes } from "crypto";
import { MaterialStorageService } from "../../common/material-storage.service";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService, private readonly materialStorage: MaterialStorageService) {}

  private async getActor(clerkUserId: string) {
    const actor = await this.prisma.user.findUnique({ where: { clerkUserId }, include: { roles: { include: { role: true } } } });
    if (!actor) throw new NotFoundException("Administrator account not found");
    return actor;
  }

  private requireSuperAdmin(actor: Awaited<ReturnType<AdminService["getActor"]>>) {
    if (!actor.roles.some((item) => item.role.name === RoleName.SUPER_ADMIN)) {
      throw new ForbiddenException("Super administrator role required");
    }
  }

  private async audit(actorId: string, action: string, entityType: string, entityId: string | null, metadata?: object) {
    await this.prisma.auditLog.create({ data: { userId: actorId, action, entityType, entityId, metadata: metadata as object } });
  }

  async getOverview(clerkUserId: string) {
    await this.getActor(clerkUserId);
    const [users, universities, materials, questions, posts, pendingMaterials, pendingReports] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.university.count(),
      this.prisma.learningMaterial.count(),
      this.prisma.question.count(),
      this.prisma.post.count({ where: { status: "PUBLISHED" } }),
      this.prisma.learningMaterial.count({ where: { status: MaterialStatus.PENDING_REVIEW } }),
      this.prisma.report.count({ where: { status: ReportStatus.PENDING } }),
    ]);

    const recent = await this.prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { firstName: true, lastName: true, profile: { select: { displayName: true } } } } } });

    return {
      metrics: { users, universities, materials, questions, posts, pendingMaterials, pendingReports },
      recent: recent.map((item) => ({ id: item.id, action: item.action, entityType: item.entityType, entityId: item.entityId, createdAt: item.createdAt, actorName: item.user?.profile?.displayName || [item.user?.firstName, item.user?.lastName].filter(Boolean).join(" ") || "System" })),
    };
  }

  async getUniversities() {
    return this.prisma.university.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { enrollments: true, programs: true, materials: true, questions: true } } } });
  }

  async createUniversity(clerkUserId: string, body: Record<string, unknown>) {
    const actor = await this.getActor(clerkUserId);
    this.requireSuperAdmin(actor);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    if (!name || !slug) throw new BadRequestException("University name and slug are required");
    const university = await this.prisma.university.create({ data: { name, slug, shortName: typeof body.shortName === "string" ? body.shortName.trim() : null, country: typeof body.country === "string" ? body.country.trim() : "Nigeria" } });
    await this.audit(actor.id, "CREATE", "UNIVERSITY", university.id, { name });
    return university;
  }

  async getMaterials() {
    const materials = await this.prisma.learningMaterial.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { course: { select: { code: true, title: true } }, topic: { select: { title: true } }, uploader: { select: { firstName: true, lastName: true, profile: { select: { displayName: true } } } } } });
    return Promise.all(materials.map(async ({ fileKey, fileSize, originalName, ...material }) => ({
      ...material,
      fileSize: fileSize?.toString() ?? null,
      originalName,
      fileUrl: fileKey ? await this.materialStorage.createReadUrl(fileKey, originalName) : null,
    })));
  }

  async updateMaterialStatus(clerkUserId: string, materialId: string, body: Record<string, unknown>) {
    const actor = await this.getActor(clerkUserId);
    const statusValue = typeof body.status === "string" ? body.status : "";
    const status = Object.values(MaterialStatus).find((item) => item === statusValue);
    if (!status) throw new BadRequestException("Invalid material status");
    const material = await this.prisma.learningMaterial.findUnique({ where: { id: materialId } });
    if (!material) throw new NotFoundException("Material not found");
    const updated = await this.prisma.learningMaterial.update({ where: { id: materialId }, data: { status, rejectionReason: status === MaterialStatus.REJECTED && typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : null, reviewerId: actor.id, reviewedAt: new Date() } });
    await this.audit(actor.id, "UPDATE_STATUS", "LEARNING_MATERIAL", materialId, { status });
    return { ...updated, fileSize: updated.fileSize?.toString() ?? null };
  }

  async getReports() {
    return this.prisma.report.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { author: { select: { firstName: true, lastName: true, profile: { select: { displayName: true } } } }, post: { select: { id: true, content: true, status: true } } } });
  }

  async updateReportStatus(clerkUserId: string, reportId: string, body: Record<string, unknown>) {
    const actor = await this.getActor(clerkUserId);
    const statusValue = typeof body.status === "string" ? body.status : "";
    const status = Object.values(ReportStatus).find((item) => item === statusValue);
    if (!status) throw new BadRequestException("Invalid report status");
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException("Report not found");
    const updated = await this.prisma.report.update({ where: { id: reportId }, data: { status } });
    await this.prisma.moderationAction.create({ data: { moderatorId: actor.id, targetType: "REPORT", targetId: reportId, action: status, reason: typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : null } });
    await this.audit(actor.id, "UPDATE_STATUS", "REPORT", reportId, { status });
    return updated;
  }

  async getUsers() {
    return this.prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { profile: true, enrollment: { include: { university: true, program: true, academicLevel: true } }, roles: { include: { role: true } } } });
  }

  async updateUserRoles(clerkUserId: string, userId: string, body: Record<string, unknown>) {
    const actor = await this.getActor(clerkUserId);
    this.requireSuperAdmin(actor);
    if (actor.id === userId) throw new BadRequestException("You cannot change your own roles");
    const requested = Array.isArray(body.roles) ? body.roles.filter((item): item is string => typeof item === "string") : [];
    const validNames = Object.values(RoleName);
    const roleNames = [...new Set(requested.filter((item) => validNames.includes(item as RoleName)))] as RoleName[];
    const target = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!target) throw new NotFoundException("User not found");

    const roles = await this.prisma.role.findMany({ where: { name: { in: roleNames } } });
    await this.prisma.$transaction(async (tx) => {
      await tx.userRole.deleteMany({ where: { userId } });
      await tx.userRole.createMany({ data: roles.map((role) => ({ userId, roleId: role.id })) });
    });
    await this.audit(actor.id, "UPDATE_ROLES", "USER", userId, { roles: roleNames });
    return { roles: roleNames };
  }

  async createInvitation(clerkUserId: string, body: Record<string, unknown>) {
    const actor = await this.getActor(clerkUserId);
    this.requireSuperAdmin(actor);

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const roleValue = typeof body.role === "string" ? body.role : "";
    const roleName = roleValue === "MODERATOR" || roleValue === "CONTENT_ADMIN" || roleValue === "SUPER_ADMIN" ? roleValue as RoleName : null;
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new BadRequestException("A valid email address is required");
    if (!roleName) throw new BadRequestException("A valid administrator role is required");

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await this.prisma.adminInvitation.create({
      data: { email, roleName, tokenHash, invitedById: actor.id, expiresAt },
    });
    await this.audit(actor.id, "CREATE_ADMIN_INVITATION", "ADMIN_INVITATION", invitation.id, { email, roleName });

    return { invitationId: invitation.id, email, roleName, expiresAt, token };
  }

  async revokeInvitation(clerkUserId: string, invitationId: string) {
    const actor = await this.getActor(clerkUserId);
    this.requireSuperAdmin(actor);
    const invitation = await this.prisma.adminInvitation.findUnique({ where: { id: invitationId } });
    if (!invitation) throw new NotFoundException("Invitation not found");
    if (invitation.status !== AdminInvitationStatus.PENDING) throw new BadRequestException("Only pending invitations can be revoked");

    await this.prisma.adminInvitation.update({ where: { id: invitationId }, data: { status: AdminInvitationStatus.REVOKED, revokedAt: new Date() } });
    await this.audit(actor.id, "REVOKE_ADMIN_INVITATION", "ADMIN_INVITATION", invitationId, { email: invitation.email });
    return { revoked: true };
  }

  async getInvitations(clerkUserId: string) {
    const actor = await this.getActor(clerkUserId);
    this.requireSuperAdmin(actor);

    return this.prisma.adminInvitation.findMany({ where: { status: AdminInvitationStatus.PENDING }, orderBy: { createdAt: "desc" } });
  }

  async getAudit() {
    return this.prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { firstName: true, lastName: true, profile: { select: { displayName: true } } } } } });
  }
}
