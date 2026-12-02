import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { EnrollmentStatus, PostStatus, ReportStatus } from "@prisma/client";
import { PrismaService } from "../../common/prisma.service";
import { MaterialStorageService, type UploadedCommunityImage } from "../../common/material-storage.service";

@Injectable()
export class CommunityService {
  constructor(private readonly prisma: PrismaService, private readonly materialStorage: MaterialStorageService) {}

  private async loadUser(clerkUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { clerkUserId },
      include: {
        profile: true,
        enrollment: { include: { university: true, program: true, academicLevel: true } },
      },
    });
    if (!user) throw new NotFoundException("Your student account has not been set up yet");
    return user;
  }

  private requireUniversity(user: Awaited<ReturnType<CommunityService["loadUser"]>>) {
    if (!user.enrollment || user.enrollment.status !== EnrollmentStatus.ACTIVE) {
      throw new BadRequestException("Complete academic onboarding to use the university community");
    }
    return user.enrollment;
  }

  private initials(name: string) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ST";
  }

  async getFeed(clerkUserId: string, query = "", filter = "Latest") {
    const user = await this.loadUser(clerkUserId);
    const enrollment = this.requireUniversity(user);
    const trimmedQuery = query.trim().slice(0, 100);

    const followingIds = await this.prisma.follow.findMany({
      where: { followerId: user.id },
      select: { followingId: true },
    });

    const posts = await this.prisma.post.findMany({
      where: {
        status: PostStatus.PUBLISHED,
        author: { is: { enrollment: { is: { universityId: enrollment.universityId } } } },
        ...(trimmedQuery ? { content: { contains: trimmedQuery, mode: "insensitive" as const } } : {}),
        ...(filter === "Following" ? { authorId: { in: followingIds.map((item) => item.followingId) } } : {}),
      },
      include: {
        author: { include: { profile: true, enrollment: { include: { university: true, program: true } } } },
        media: { orderBy: { sortOrder: "asc" } },
        comments: { where: { parentId: null }, orderBy: { createdAt: "asc" }, take: 3, include: { author: { include: { profile: true } }, replies: { orderBy: { createdAt: "asc" }, take: 3, include: { author: { include: { profile: true } } } } } },
        likes: { select: { userId: true } },
        saves: { where: { userId: user.id }, select: { userId: true } },
        _count: { select: { comments: true, likes: true, saves: true } },
      },
      orderBy: filter === "Popular" ? { likes: { _count: "desc" } } : { createdAt: "desc" },
      take: 50,
    });

    const peers = await this.prisma.user.findMany({
      where: { status: "ACTIVE", enrollment: { is: { universityId: enrollment.universityId, status: EnrollmentStatus.ACTIVE } }, id: { not: user.id } },
      take: 4,
      include: { profile: true },
      orderBy: { createdAt: "desc" },
    });

    const peerCount = await this.prisma.user.count({
      where: { status: "ACTIVE", enrollment: { is: { universityId: enrollment.universityId, status: EnrollmentStatus.ACTIVE } } },
    });

    const followedIds = new Set(followingIds.map((item) => item.followingId));

    return {
      university: enrollment.university.name,
      peerCount,
      peers: peers.map((peer) => {
        const name = peer.profile?.displayName || [peer.firstName, peer.lastName].filter(Boolean).join(" ") || "Student";
        return { id: peer.id, name, initials: this.initials(name), avatarUrl: peer.avatarUrl, followed: followedIds.has(peer.id) };
      }),
      posts: await Promise.all(posts.map(async (post) => {
        const name = post.author.profile?.displayName || [post.author.firstName, post.author.lastName].filter(Boolean).join(" ") || "Student";
        return {
          id: post.id,
          content: post.content,
          createdAt: post.createdAt,
          author: { id: post.authorId, name, initials: this.initials(name), avatarUrl: post.author.avatarUrl, university: post.author.enrollment?.university.name ?? null, program: post.author.enrollment?.program.name ?? null },
          media: await Promise.all(post.media.map(async (item) => ({
            id: item.id,
            mimeType: item.mimeType,
            url: await this.materialStorage.createMediaReadUrl(item.fileKey, item.mimeType),
          }))),
          likeCount: post._count.likes,
          commentCount: post._count.comments,
          savedCount: post._count.saves,
          liked: post.likes.some((like) => like.userId === user.id),
          saved: post.saves.length > 0,
          isOwn: post.authorId === user.id,
          comments: post.comments.map((comment) => ({
            id: comment.id,
            content: comment.content,
            createdAt: comment.createdAt,
            author: { id: comment.authorId, name: comment.author.profile?.displayName || [comment.author.firstName, comment.author.lastName].filter(Boolean).join(" ") || "Student", initials: this.initials(comment.author.profile?.displayName || [comment.author.firstName, comment.author.lastName].filter(Boolean).join(" ") || "Student") },
            replies: comment.replies.map((reply) => ({ id: reply.id, content: reply.content, createdAt: reply.createdAt, author: { id: reply.authorId, name: reply.author.profile?.displayName || [reply.author.firstName, reply.author.lastName].filter(Boolean).join(" ") || "Student", initials: this.initials(reply.author.profile?.displayName || [reply.author.firstName, reply.author.lastName].filter(Boolean).join(" ") || "Student") } })),
          })),
        };
      })),
    };
  }

  async createPost(clerkUserId: string, body: Record<string, unknown>, images: UploadedCommunityImage[] = []) {
    const user = await this.loadUser(clerkUserId);
    this.requireUniversity(user);
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!content && !images.length) throw new BadRequestException("Write a post or attach an image before publishing");
    if (content.length > 3000) throw new BadRequestException("Posts may not exceed 3000 characters");
    const storedImages: Array<{ key: string; mimeType: string }> = [];
    try {
      for (const image of images) {
        const mimeType = image.mimetype.toLowerCase();
        const bytes = image.buffer;
        const isJpeg = mimeType === "image/jpeg" && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        const isPng = mimeType === "image/png" && bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        const isWebp = mimeType === "image/webp" && bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
        if (!isJpeg && !isPng && !isWebp) throw new BadRequestException("Only valid JPEG, PNG, or WebP images are supported");
        if (!image.size || image.size > 8 * 1024 * 1024) throw new BadRequestException("Each image must be smaller than 8 MB");
        storedImages.push(await this.materialStorage.uploadCommunityImage(image, mimeType));
      }

      return await this.prisma.post.create({
        data: {
          authorId: user.id,
          content,
          status: PostStatus.PUBLISHED,
          media: { create: storedImages.map((image, sortOrder) => ({ fileKey: image.key, mimeType: image.mimeType, sortOrder })) },
        },
        include: { media: true },
      });
    } catch (error) {
      await Promise.all(storedImages.map((image) => this.materialStorage.delete(image.key).catch(() => undefined)));
      throw error;
    }
  }

  async deletePost(clerkUserId: string, postId: string) {
    const user = await this.loadUser(clerkUserId);
    const deleted = await this.prisma.post.updateMany({ where: { id: postId, authorId: user.id, status: PostStatus.PUBLISHED }, data: { status: PostStatus.REMOVED } });
    if (!deleted.count) throw new NotFoundException("Post not found or unavailable");
    return { deleted: true };
  }

  async likePost(clerkUserId: string, postId: string) {
    const user = await this.loadUser(clerkUserId);
    await this.requireAccessiblePost(user, postId);
    await this.prisma.postLike.upsert({ where: { postId_userId: { postId, userId: user.id } }, update: {}, create: { postId, userId: user.id } });
    return { liked: true };
  }

  async unlikePost(clerkUserId: string, postId: string) {
    const user = await this.loadUser(clerkUserId);
    await this.requireAccessiblePost(user, postId);
    await this.prisma.postLike.deleteMany({ where: { postId, userId: user.id } });
    return { liked: false };
  }

  async savePost(clerkUserId: string, postId: string) {
    const user = await this.loadUser(clerkUserId);
    await this.requireAccessiblePost(user, postId);
    await this.prisma.postSave.upsert({ where: { postId_userId: { postId, userId: user.id } }, update: {}, create: { userId: user.id, postId } });
    return { saved: true };
  }

  async unsavePost(clerkUserId: string, postId: string) {
    const user = await this.loadUser(clerkUserId);
    await this.requireAccessiblePost(user, postId);
    await this.prisma.postSave.deleteMany({ where: { postId, userId: user.id } });
    return { saved: false };
  }

  async addComment(clerkUserId: string, postId: string, body: Record<string, unknown>) {
    const user = await this.loadUser(clerkUserId);
    await this.requireAccessiblePost(user, postId);
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const parentId = typeof body.parentId === "string" ? body.parentId : null;
    if (!content) throw new BadRequestException("Write a comment before sending");
    if (content.length > 1500) throw new BadRequestException("Comments may not exceed 1500 characters");
    if (parentId) {
      const parent = await this.prisma.comment.findFirst({ where: { id: parentId, postId } });
      if (!parent) throw new NotFoundException("Comment not found");
    }
    return this.prisma.comment.create({ data: { postId, authorId: user.id, parentId, content } });
  }

  async reportPost(clerkUserId: string, postId: string, body: Record<string, unknown>) {
    const user = await this.loadUser(clerkUserId);
    await this.requireAccessiblePost(user, postId);
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (!reason) throw new BadRequestException("Select a report reason");
    if (reason.length > 200) throw new BadRequestException("Report reason is too long");
    const description = typeof body.description === "string" ? body.description.trim().slice(0, 1000) : null;
    await this.prisma.report.create({ data: { authorId: user.id, postId, reason, description, status: ReportStatus.PENDING } });
    return { reported: true };
  }

  async followUser(clerkUserId: string, targetUserId: string) {
    const user = await this.loadUser(clerkUserId);
    if (user.id === targetUserId) throw new BadRequestException("You cannot follow yourself");
    const target = await this.prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true } });
    if (!target) throw new NotFoundException("User not found");
    await this.prisma.follow.upsert({ where: { followerId_followingId: { followerId: user.id, followingId: targetUserId } }, update: {}, create: { followerId: user.id, followingId: targetUserId } });
    return { following: true };
  }

  async unfollowUser(clerkUserId: string, targetUserId: string) {
    const user = await this.loadUser(clerkUserId);
    await this.prisma.follow.deleteMany({ where: { followerId: user.id, followingId: targetUserId } });
    return { following: false };
  }

  private async requireAccessiblePost(user: Awaited<ReturnType<CommunityService["loadUser"]>>, postId: string) {
    const post = await this.prisma.post.findFirst({
      where: { id: postId, status: PostStatus.PUBLISHED, author: { is: { enrollment: { is: { universityId: user.enrollment?.universityId } } } } },
      select: { id: true },
    });
    if (!post) throw new NotFoundException("Post not found");
  }
}
