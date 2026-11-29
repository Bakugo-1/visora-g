import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { Auth, type AuthContext } from "../../common/auth.decorator";
import { ClerkAuthGuard } from "../../common/auth.guard";
import { CommunityService } from "./community.service";

@Controller("community")
@UseGuards(ClerkAuthGuard)
export class CommunityController {
  constructor(private readonly community: CommunityService) {}

  @Get("feed")
  getFeed(
    @Auth() auth: AuthContext,
    @Query("q") query?: string,
    @Query("filter") filter?: string,
  ) {
    return this.community.getFeed(auth.clerkUserId, query, filter);
  }

  @Post("posts")
  createPost(@Auth() auth: AuthContext, @Body() body: Record<string, unknown>) {
    return this.community.createPost(auth.clerkUserId, body);
  }

  @Delete("posts/:postId")
  deletePost(@Auth() auth: AuthContext, @Param("postId") postId: string) {
    return this.community.deletePost(auth.clerkUserId, postId);
  }

  @Put("posts/:postId/like")
  likePost(@Auth() auth: AuthContext, @Param("postId") postId: string) {
    return this.community.likePost(auth.clerkUserId, postId);
  }

  @Delete("posts/:postId/like")
  unlikePost(@Auth() auth: AuthContext, @Param("postId") postId: string) {
    return this.community.unlikePost(auth.clerkUserId, postId);
  }

  @Put("posts/:postId/save")
  savePost(@Auth() auth: AuthContext, @Param("postId") postId: string) {
    return this.community.savePost(auth.clerkUserId, postId);
  }

  @Delete("posts/:postId/save")
  unsavePost(@Auth() auth: AuthContext, @Param("postId") postId: string) {
    return this.community.unsavePost(auth.clerkUserId, postId);
  }

  @Post("posts/:postId/comments")
  addComment(@Auth() auth: AuthContext, @Param("postId") postId: string, @Body() body: Record<string, unknown>) {
    return this.community.addComment(auth.clerkUserId, postId, body);
  }

  @Post("posts/:postId/report")
  reportPost(@Auth() auth: AuthContext, @Param("postId") postId: string, @Body() body: Record<string, unknown>) {
    return this.community.reportPost(auth.clerkUserId, postId, body);
  }

  @Put("users/:userId/follow")
  followUser(@Auth() auth: AuthContext, @Param("userId") userId: string) {
    return this.community.followUser(auth.clerkUserId, userId);
  }

  @Delete("users/:userId/follow")
  unfollowUser(@Auth() auth: AuthContext, @Param("userId") userId: string) {
    return this.community.unfollowUser(auth.clerkUserId, userId);
  }
}
