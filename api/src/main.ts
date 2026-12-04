import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { registerProcessHandlers } from './common/process-handlers';
import { Env } from './config/env';
import { setupSwagger } from './swagger.setup';

async function bootstrap(): Promise<void> {
  registerProcessHandlers(process, new Logger('Process'));

  const app = await NestFactory.create(AppModule);
  configureApp(app);
  setupSwagger(app);

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  await app.listen(config.get('API_PORT', { infer: true }));
}

void bootstrap();
