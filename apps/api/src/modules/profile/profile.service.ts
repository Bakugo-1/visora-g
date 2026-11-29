import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { EnrollmentStatus, MaterialStatus } from "@prisma/client";
import { PrismaService } from "../../common/prisma.service";

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  private async getUser(clerkUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { clerkUserId },
      include: {
        profile: true,
        preferences: true,
        enrollment: { include: { university: true, program: true, academicLevel: { include: { semesters: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } } } },
      },
    });
    if (!user) throw new NotFoundException("Your student account has not been set up yet");
    return user;
  }

  async getProfile(clerkUserId: string) {
    const user = await this.getUser(clerkUserId);
    const enrollment = user.enrollment?.status === EnrollmentStatus.ACTIVE ? user.enrollment : null;
    const semester = enrollment?.academicLevel.semesters.at(-1) ?? null;

    const [materialViews, savedMaterials, completedAttempts, practiceAnswers, communityPosts, postReplies, savedPosts] = await Promise.all([
      this.prisma.materialView.count({ where: { userId: user.id } }),
      this.prisma.materialSave.count({ where: { userId: user.id } }),
      this.prisma.testAttempt.count({ where: { userId: user.id, status: { in: ["SUBMITTED", "GRADED"] } } }),
      this.prisma.attemptAnswer.count({ where: { attempt: { userId: user.id } } }),
      this.prisma.post.count({ where: { authorId: user.id, status: "PUBLISHED" } }),
      this.prisma.comment.count({ where: { authorId: user.id, parentId: { not: null } } }),
      this.prisma.postSave.count({ where: { userId: user.id } }),
    ]);

    const preferences = user.preferences ?? { emailNotifications: true, studyReminders: true, communityUpdates: true };
    const displayName = user.profile?.displayName || [user.firstName, user.lastName].filter(Boolean).join(" ") || "Student";

    return {
      student: { id: user.id, displayName, email: user.email, avatarUrl: user.avatarUrl, bio: user.profile?.bio ?? null, phoneNumber: user.profile?.phoneNumber ?? null, memberSince: user.createdAt },
      academic: enrollment ? { university: enrollment.university.name, universityShortName: enrollment.university.shortName, program: enrollment.program.name, level: enrollment.academicLevel.name, semester: semester?.name ?? null, matricNumber: enrollment.matricNumber } : null,
      interests: user.profile?.interests ?? [],
      preferences,
      metrics: { materialsViewed: materialViews, savedMaterials, completedAttempts, practiceAnswers, communityPosts, postReplies, savedPosts },
    };
  }

  async getSaved(clerkUserId: string) {
    const user = await this.getUser(clerkUserId);
    const [materials, posts] = await Promise.all([
      this.prisma.materialSave.findMany({
        where: { userId: user.id, material: { status: MaterialStatus.APPROVED } },
        include: { material: { include: { course: { select: { id: true, code: true, title: true } }, topic: { select: { id: true, title: true } } } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      this.prisma.postSave.findMany({
        where: { userId: user.id, post: { status: "PUBLISHED" } },
        include: { post: { include: { author: { include: { profile: true } } } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    ]);

    return {
      materials: materials.map((item) => ({ id: item.material.id, title: item.material.title, type: item.material.type, externalUrl: item.material.externalUrl, course: item.material.course ? { id: item.material.course.id, code: item.material.course.code, title: item.material.course.title } : null, topic: item.material.topic ? { id: item.material.topic.id, title: item.material.topic.title } : null, savedAt: item.createdAt })),
      posts: posts.map((item) => ({ id: item.post.id, content: item.post.content, createdAt: item.post.createdAt, savedAt: item.createdAt, authorName: item.post.author.profile?.displayName || [item.post.author.firstName, item.post.author.lastName].filter(Boolean).join(" ") || "Student" })),
    };
  }

  async updateProfile(clerkUserId: string, body: Record<string, unknown>) {
    const user = await this.getUser(clerkUserId);
    const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 100) : undefined;
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 500) : undefined;
    const phoneNumber = typeof body.phoneNumber === "string" ? body.phoneNumber.trim().slice(0, 30) : undefined;
    const interests = Array.isArray(body.interests) ? body.interests.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 20) : undefined;

    await this.prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: { ...(displayName !== undefined ? { displayName } : {}), ...(bio !== undefined ? { bio } : {}), ...(phoneNumber !== undefined ? { phoneNumber } : {}), ...(interests !== undefined ? { interests } : {}) },
      create: { userId: user.id, ...(displayName !== undefined ? { displayName } : {}), ...(bio !== undefined ? { bio } : {}), ...(phoneNumber !== undefined ? { phoneNumber } : {}), ...(interests !== undefined ? { interests } : {}) },
    });
    return this.getProfile(clerkUserId);
  }

  async updatePreferences(clerkUserId: string, body: Record<string, unknown>) {
    const user = await this.getUser(clerkUserId);
    const emailNotifications = typeof body.emailNotifications === "boolean" ? body.emailNotifications : undefined;
    const studyReminders = typeof body.studyReminders === "boolean" ? body.studyReminders : undefined;
    const communityUpdates = typeof body.communityUpdates === "boolean" ? body.communityUpdates : undefined;

    if (emailNotifications === undefined && studyReminders === undefined && communityUpdates === undefined) {
      throw new BadRequestException("Provide at least one preference");
    }

    await this.prisma.accountPreference.upsert({
      where: { userId: user.id },
      update: { ...(emailNotifications !== undefined ? { emailNotifications } : {}), ...(studyReminders !== undefined ? { studyReminders } : {}), ...(communityUpdates !== undefined ? { communityUpdates } : {}) },
      create: { userId: user.id, ...(emailNotifications !== undefined ? { emailNotifications } : {}), ...(studyReminders !== undefined ? { studyReminders } : {}), ...(communityUpdates !== undefined ? { communityUpdates } : {}) },
    });
    return this.getProfile(clerkUserId);
  }

  async getNotifications(clerkUserId: string) {
    const user = await this.getUser(clerkUserId);
    const notifications = await this.prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
    return { unreadCount: notifications.filter((item) => !item.readAt).length, notifications };
  }

  async markNotificationsRead(clerkUserId: string) {
    const user = await this.getUser(clerkUserId);
    await this.prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
    return { unreadCount: 0 };
  }
}
