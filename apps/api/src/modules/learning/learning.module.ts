import { Module } from "@nestjs/common";
import { PrismaService } from "../../common/prisma.service";
import { LearningController } from "./learning.controller";
import { LearningService } from "./learning.service";
import { MaterialStorageService } from "../../common/material-storage.service";

@Module({
  controllers: [LearningController],
  providers: [LearningService, MaterialStorageService, PrismaService],
})
export class LearningModule {}
