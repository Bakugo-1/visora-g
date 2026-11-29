import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AcademicModule } from "./modules/academic/academic.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { LearningModule } from "./modules/learning/learning.module";
import { PracticeModule } from "./modules/practice/practice.module";
import { AiModule } from "./modules/ai/ai.module";
import { CommunityModule } from "./modules/community/community.module";
import { UsersModule } from "./modules/users/users.module";
import { ProfileModule } from "./modules/profile/profile.module";
import { AdminModule } from "./modules/admin/admin.module";
import { HealthModule } from "./modules/health/health.module";

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), AcademicModule, AiModule, CommunityModule, DashboardModule, LearningModule, PracticeModule, UsersModule, ProfileModule, AdminModule, HealthModule],
})
export class AppModule {}
