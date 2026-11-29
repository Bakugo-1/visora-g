import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { validateProductionConfig } from "./config/production.config";

async function bootstrap() {
  validateProductionConfig();
  const app = await NestFactory.create(AppModule);
  const allowedOrigins = (process.env.WEB_ORIGINS ?? "http://localhost:3000,http://localhost:3002")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({
    origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true);
      else callback(new Error(`Origin ${origin} is not allowed by CORS`), false);
    },
    credentials: true,
  });
  await app.listen(process.env.PORT ?? 3001);
}

void bootstrap();
