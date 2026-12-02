import { Module } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { CommunityController } from "./community.controller";
import { CommunityService } from "./community.service";
import { MaterialStorageService } from "../../common/material-storage.service";

@Module({
  controllers: [CommunityController],
  providers: [CommunityService, MaterialStorageService, PrismaService],
})
export class CommunityModule {}
