import { CanActivate, ExecutionContext, Injectable, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { verifyToken } from "@clerk/backend";
import { PrismaService } from "./prisma.service";

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authorization = request.headers.authorization as string | undefined;
    if (!authorization?.startsWith("Bearer ")) throw new UnauthorizedException("Authentication required");

    try {
      const payload = await verifyToken(authorization.slice("Bearer ".length), { secretKey: process.env.CLERK_SECRET_KEY });
      const user = await this.prisma.user.findUnique({
        where: { clerkUserId: payload.sub },
        include: { roles: { include: { role: true } } },
      });
      if (!user) throw new ForbiddenException("Administrator account is not provisioned");

      const roleNames = user.roles.map((item) => item.role.name);
      if (!roleNames.some((role) => role === "SUPER_ADMIN" || role === "CONTENT_ADMIN" || role === "MODERATOR")) {
        throw new ForbiddenException("Administrator role required");
      }

      request.auth = { clerkUserId: payload.sub, sessionId: payload.sid };
      return true;
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      throw new UnauthorizedException("Invalid or expired session");
    }
  }
}
