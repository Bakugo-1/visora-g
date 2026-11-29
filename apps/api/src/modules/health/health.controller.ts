import { Controller, Get } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getHealth() {
    let database = "ok";
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = "degraded";
    }
    return { status: database === "ok" ? "ok" : "degraded", database, timestamp: new Date().toISOString() };
  }
}
