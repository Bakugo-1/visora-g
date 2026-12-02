import { Module } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { AdminAuthGuard } from "../../common/admin.guard";
import { AdminController } from "./admin.controller";
import { AdminService } from "./admin.service";
import { MaterialStorageService } from "../../common/material-storage.service";

@Module({
  controllers: [AdminController],
  providers: [AdminService, AdminAuthGuard, MaterialStorageService, PrismaService],
})
export class AdminModule {}
