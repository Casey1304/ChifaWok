import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/config/configure-app';
import { PrismaService } from '../src/prisma/prisma.service';

describe('API de ChifaWok', () => {
  let app: INestApplication;
  const findProductos = jest.fn().mockResolvedValue([]);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ConfigService)
      .useValue(
        new ConfigService({ app: { apiPrefix: 'api/v1', jwtSecret: 'clave-solo-para-pruebas' } }),
      )
      .overrideProvider(PrismaService)
      .useValue({
        $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
        producto: { findMany: findProductos },
      })
      .compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('sirve salud y Swagger en el prefijo documentado', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect(({ body }) => expect(body).toMatchObject({ status: 'ok', database: 'up' }));
    await request(app.getHttpServer())
      .get('/api/v1/docs-json')
      .expect(200)
      .expect(({ body }) => expect(body.paths).toHaveProperty('/api/v1/health'));
    await request(app.getHttpServer()).get('/api/v1/v1/health').expect(404);
  });

  it('aplica los filtros booleanos de la carta y rechaza valores inválidos', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/productos?disponible=false&destacado=true')
      .expect(200);
    expect(findProductos).toHaveBeenCalledWith(
      expect.objectContaining({ where: { disponible: false, destacado: true } }),
    );
    await request(app.getHttpServer()).get('/api/v1/productos?disponible=no').expect(400);
  });

  it('exige autenticación para consultar pedidos', async () => {
    await request(app.getHttpServer()).get('/api/v1/pedidos').expect(401);
  });
});
