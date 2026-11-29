import { createClerkClient } from "@clerk/backend";
import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { AdminInvitationStatus, RoleName } from "@prisma/client";
import { createHash } from "crypto";
import { PrismaService } from "../../common/prisma.service";

interface OnboardingInput {
  universityId: string;
  programId: string;
  academicLevelId: string;
  displayName?: string;
  phoneNumber?: string;
  matricNumber?: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async provision(clerkUserId: string) {
    const existing = await this.prisma.user.findUnique({
      where: { clerkUserId },
      include: { enrollment: true, roles: { include: { role: true } }, profile: true },
    });
    if (existing) return existing;

    const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
    const clerkUser = await clerk.users.getUser(clerkUserId);
    const email = clerkUser.emailAddresses.find((item) => item.id === clerkUser.primaryEmailAddressId)?.emailAddress
      ?? clerkUser.emailAddresses[0]?.emailAddress;

    if (!email) throw new BadRequestException("The Clerk account has no email address");

    const studentRole = await this.prisma.role.findUnique({ where: { name: "STUDENT" } });

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          clerkUserId,
          email,
          firstName: clerkUser.firstName,
          lastName: clerkUser.lastName,
          avatarUrl: clerkUser.imageUrl,
        },
      });

      if (studentRole) {
        await tx.userRole.create({ data: { userId: user.id, roleId: studentRole.id } });
      }

      return tx.user.findUnique({
        where: { id: user.id },
        include: { enrollment: true, roles: { include: { role: true } }, profile: true },
      });
    });
  }

  async getOrProvision(clerkUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { clerkUserId },
      include: { enrollment: true, roles: { include: { role: true } }, profile: true },
    });

    if (!user) throw new BadRequestException("Local user provisioning is required");
    return user;
  }

  async completeOnboarding(clerkUserId: string, input: OnboardingInput) {
    if (!input.universityId || !input.programId || !input.academicLevelId) {
      throw new BadRequestException("University, program, and academic level are required");
    }

    const [university, program, level] = await Promise.all([
      this.prisma.university.findUnique({ where: { id: input.universityId } }),
      this.prisma.program.findUnique({ where: { id: input.programId } }),
      this.prisma.academicLevel.findUnique({ where: { id: input.academicLevelId } }),
    ]);

    if (!university?.isActive) throw new BadRequestException("University is unavailable");
    if (!program?.isActive || program.universityId !== university.id) throw new BadRequestException("Programme is unavailable");
    if (!level?.isActive || level.programId !== program.id) throw new BadRequestException("Academic level is unavailable");

    const user = await this.prisma.user.findUnique({ where: { clerkUserId } });
    if (!user) throw new BadRequestException("Local user must be provisioned before onboarding");

    const studentRole = await this.prisma.role.findUnique({ where: { name: "STUDENT" } });

    await this.prisma.$transaction(async (tx) => {
      await tx.studentProfile.upsert({
        where: { userId: user.id },
        update: { displayName: input.displayName, phoneNumber: input.phoneNumber },
        create: { userId: user.id, displayName: input.displayName, phoneNumber: input.phoneNumber },
      });

      await tx.studentEnrollment.upsert({
        where: { userId: user.id },
        update: { universityId: university.id, programId: program.id, academicLevelId: level.id, status: "ACTIVE", matricNumber: input.matricNumber },
        create: { userId: user.id, universityId: university.id, programId: program.id, academicLevelId: level.id, status: "ACTIVE", matricNumber: input.matricNumber },
      });

      if (studentRole) {
        await tx.userRole.upsert({
          where: { userId_roleId: { userId: user.id, roleId: studentRole.id } },
          update: {},
          create: { userId: user.id, roleId: studentRole.id },
        });
      }
    });

    return this.prisma.user.findUnique({
      where: { clerkUserId },
      include: { enrollment: true, roles: { include: { role: true } }, profile: true },
    });
  }

  async bootstrapSuperAdmin(clerkUserId: string, body: Record<string, unknown>) {
    const secret = typeof body.secret === "string" ? body.secret : "";
    if (!process.env.ADMIN_BOOTSTRAP_SECRET || secret !== process.env.ADMIN_BOOTSTRAP_SECRET) {
      throw new ForbiddenException("Invalid bootstrap secret");
    }

    const existing = await this.prisma.userRole.findFirst({ where: { role: { is: { name: RoleName.SUPER_ADMIN } } } });
    if (existing) throw new ForbiddenException("A super administrator already exists");

    const user = await this.prisma.user.findUnique({ where: { clerkUserId } });
    if (!user) throw new BadRequestException("Provision your account before bootstrapping an administrator");
    const role = await this.prisma.role.findUnique({ where: { name: RoleName.SUPER_ADMIN } });
    if (!role) throw new BadRequestException("SUPER_ADMIN role is not seeded");

    await this.prisma.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: role.id } }, update: {}, create: { userId: user.id, roleId: role.id } });
    await this.prisma.auditLog.create({ data: { userId: user.id, action: "BOOTSTRAP_SUPER_ADMIN", entityType: "USER", entityId: user.id, metadata: { clerkUserId } } });
    return { bootstrapped: true };
  }

  async acceptAdminInvitation(clerkUserId: string, body: Record<string, unknown>) {
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!token) throw new BadRequestException("Invitation token is required");

    const user = await this.prisma.user.findUnique({ where: { clerkUserId } });
    if (!user) throw new BadRequestException("Provision your account before accepting an administrator invitation");

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const invitation = await this.prisma.adminInvitation.findUnique({ where: { tokenHash } });
    if (!invitation) throw new BadRequestException("Invitation is invalid");
    if (invitation.status !== AdminInvitationStatus.PENDING) throw new BadRequestException("Invitation is no longer pending");
    if (invitation.expiresAt <= new Date()) {
      await this.prisma.adminInvitation.update({ where: { id: invitation.id }, data: { status: AdminInvitationStatus.EXPIRED } });
      throw new BadRequestException("Invitation has expired");
    }
    if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new ForbiddenException("This invitation was issued for a different account");
    }

    const role = await this.prisma.role.findUnique({ where: { name: invitation.roleName } });
    if (!role) throw new BadRequestException("The invited role is not available");

    await this.prisma.$transaction(async (tx) => {
      await tx.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: role.id } }, update: {}, create: { userId: user.id, roleId: role.id } });
      await tx.adminInvitation.update({ where: { id: invitation.id }, data: { status: AdminInvitationStatus.ACCEPTED, acceptedById: user.id, acceptedAt: new Date() } });
    });
    await this.prisma.auditLog.create({ data: { userId: user.id, action: "ACCEPT_ADMIN_INVITATION", entityType: "ADMIN_INVITATION", entityId: invitation.id, metadata: { roleName: invitation.roleName } } });
    return { accepted: true, roleName: invitation.roleName };
  }
}
