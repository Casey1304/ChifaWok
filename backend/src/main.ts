import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join, posix } from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { configureApp } from './config/configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const port = app.get(ConfigService).getOrThrow<number>('app.port');
  const apiPrefix = configureApp(app);
  const webDir = process.env.SERVE_WEB_DIR;
  if (webDir) {
    const apiPath = `/${apiPrefix.replace(/^\/+|\/+$/g, '')}`;
    app.useStaticAssets(webDir, { index: false });
    app.use((req: Request, res: Response, next: NextFunction) => {
      const rutaApi = req.path === apiPath || req.path.startsWith(`${apiPath}/`);
      const navegacion = (req.method === 'GET' || req.method === 'HEAD') && req.accepts('html');
      if (rutaApi || !navegacion || posix.extname(req.path)) {
        next();
        return;
      }
      res.sendFile(join(webDir, 'index.html'));
    });
  }

  await app.listen(port);
  console.log(`ChifaWok API escuchando en http://localhost:${port}/${apiPrefix}`);
  console.log(`Documentacion Swagger en http://localhost:${port}/${apiPrefix}/docs`);
}

bootstrap();
