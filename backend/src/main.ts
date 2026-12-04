import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { configureApp } from './config/configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const port = app.get(ConfigService).getOrThrow<number>('app.port');
  const apiPrefix = configureApp(app);

  await app.listen(port);
  console.log(`ChifaWok API escuchando en http://localhost:${port}/${apiPrefix}`);
  console.log(`Documentacion Swagger en http://localhost:${port}/${apiPrefix}/docs`);
}

bootstrap();
