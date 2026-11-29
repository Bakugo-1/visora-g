import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";
import { Auth, type AuthContext } from "../../common/auth.decorator";
import { ClerkAuthGuard } from "../../common/auth.guard";
import { ProfileService } from "./profile.service";

@Controller("profile")
@UseGuards(ClerkAuthGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get("me")
  getProfile(@Auth() auth: AuthContext) {
    return this.profile.getProfile(auth.clerkUserId);
  }

  @Get("saved")
  getSaved(@Auth() auth: AuthContext) {
    return this.profile.getSaved(auth.clerkUserId);
  }

  @Put("me")
  updateProfile(@Auth() auth: AuthContext, @Body() body: Record<string, unknown>) {
    return this.profile.updateProfile(auth.clerkUserId, body);
  }

  @Put("preferences")
  updatePreferences(@Auth() auth: AuthContext, @Body() body: Record<string, unknown>) {
    return this.profile.updatePreferences(auth.clerkUserId, body);
  }

  @Get("notifications")
  getNotifications(@Auth() auth: AuthContext) {
    return this.profile.getNotifications(auth.clerkUserId);
  }

  @Put("notifications/read")
  markNotificationsRead(@Auth() auth: AuthContext) {
    return this.profile.markNotificationsRead(auth.clerkUserId);
  }
}
