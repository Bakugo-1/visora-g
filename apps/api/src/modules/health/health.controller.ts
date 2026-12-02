import { Controller, Get, Res } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getHealth(@Res({ passthrough: true }) response: { status: (code: number) => void }) {
    let database = "ok";
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = "degraded";
      response.status(503);
    }
    return { status: database === "ok" ? "ok" : "degraded", database, timestamp: new Date().toISOString() };
  }
}
