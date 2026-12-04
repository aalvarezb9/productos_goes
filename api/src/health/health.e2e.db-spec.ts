import { Server } from 'http';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { AuthModule } from '../auth/auth.module';
import { buildDataSourceOptions } from '../database/data-source.options';
import {
  createTestDatabase,
  TestDatabase,
} from '../database/testing/test-database';
import { HealthModule } from './health.module';

interface HealthBody {
  status: string;
  info?: Record<string, { status: string }>;
  error?: Record<string, { status: string; message?: string }>;
}

describe('GET /health con una base real', () => {
  let db: TestDatabase;
  let app: INestApplication;
  let server: Server;
  let dropped = false;

  beforeAll(async () => {
    db = await createTestDatabase();
    const moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          ...buildDataSourceOptions({ DATABASE_URL: db.url }),
          autoLoadEntities: true,
        }),
        AuthModule,
        HealthModule,
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
    if (!dropped) {
      await db.drop();
    }
  });

  it('con la base arriba responde 200 y la marca como activa, sin token ni cabeceras', async () => {
    const res = await request(server).get('/health').expect(200);
    const body = res.body as HealthBody;

    expect(body.status).toBe('ok');
    expect(body.info?.api.status).toBe('up');
    expect(body.info?.database.status).toBe('up');
  });

  it('si la base deja de existir responde 503 e indica que la base cayó, no la API', async () => {
    await db.drop();
    dropped = true;

    const res = await request(server).get('/health').expect(503);
    const body = res.body as HealthBody;

    expect(body.status).toBe('error');
    expect(body.error?.database.status).toBe('down');
    expect(body.info?.api.status).toBe('up');
  });
});
