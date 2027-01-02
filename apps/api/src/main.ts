import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app";

async function start() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.WEB_ORIGIN || "http://127.0.0.1:3000", credentials: true });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 4100), "127.0.0.1");
}

void start();
