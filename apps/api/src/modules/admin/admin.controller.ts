import { Body, Controller, Get, Param, Post, Put, UseGuards } from "@nestjs/common";
import { Auth, type AuthContext } from "../../common/auth.decorator";
import { AdminAuthGuard } from "../../common/admin.guard";
import { AdminService } from "./admin.service";

@Controller("admin")
@UseGuards(AdminAuthGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("overview")
  overview(@Auth() auth: AuthContext) {
    return this.admin.getOverview(auth.clerkUserId);
  }

  @Get("universities")
  universities() {
    return this.admin.getUniversities();
  }

  @Post("universities")
  createUniversity(@Auth() auth: AuthContext, @Body() body: Record<string, unknown>) {
    return this.admin.createUniversity(auth.clerkUserId, body);
  }

  @Get("materials")
  materials() {
    return this.admin.getMaterials();
  }

  @Put("materials/:materialId/status")
  updateMaterialStatus(@Auth() auth: AuthContext, @Param("materialId") materialId: string, @Body() body: Record<string, unknown>) {
    return this.admin.updateMaterialStatus(auth.clerkUserId, materialId, body);
  }

  @Get("reports")
  reports() {
    return this.admin.getReports();
  }

  @Put("reports/:reportId/status")
  updateReportStatus(@Auth() auth: AuthContext, @Param("reportId") reportId: string, @Body() body: Record<string, unknown>) {
    return this.admin.updateReportStatus(auth.clerkUserId, reportId, body);
  }

  @Get("users")
  users() {
    return this.admin.getUsers();
  }

  @Put("users/:userId/roles")
  updateUserRoles(@Auth() auth: AuthContext, @Param("userId") userId: string, @Body() body: Record<string, unknown>) {
    return this.admin.updateUserRoles(auth.clerkUserId, userId, body);
  }

  @Get("audit")
  audit() {
    return this.admin.getAudit();
  }

  @Get("invitations")
  invitations(@Auth() auth: AuthContext) {
    return this.admin.getInvitations(auth.clerkUserId);
  }

  @Post("invitations")
  createInvitation(@Auth() auth: AuthContext, @Body() body: Record<string, unknown>) {
    return this.admin.createInvitation(auth.clerkUserId, body);
  }

  @Put("invitations/:invitationId/revoke")
  revokeInvitation(@Auth() auth: AuthContext, @Param("invitationId") invitationId: string) {
    return this.admin.revokeInvitation(auth.clerkUserId, invitationId);
  }
}
