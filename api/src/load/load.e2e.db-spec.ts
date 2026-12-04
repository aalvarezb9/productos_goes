import { join } from 'path';
import { Server } from 'http';
import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { AuthModule } from '../auth/auth.module';
import { ApiResponse } from '../common/interfaces/api-response.interface';
import { buildDataSourceOptions } from '../database/data-source.options';
import { Product } from '../database/entities/product.entity';
import {
  createTestDatabase,
  TestDatabase,
} from '../database/testing/test-database';
import { LoadSummary } from './interfaces/load-summary.interface';
import { LoadModule } from './load.module';

const csvPath = join(__dirname, '..', '..', '..', 'data', 'productos.csv');

describe('POST /load de punta a punta (PostgreSQL real)', () => {
  let db: TestDatabase;
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    db = await createTestDatabase();
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ CSV_PATH: csvPath })],
        }),
        TypeOrmModule.forRoot({
          ...buildDataSourceOptions({ DATABASE_URL: db.url }),
          autoLoadEntities: true,
        }),
        AuthModule,
        LoadModule,
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
    await db.drop();
  });

  it('sin token ni cabeceras carga el CSV y devuelve el resumen', async () => {
    const res = await request(server).post('/load').expect(200);
    const body = res.body as ApiResponse<LoadSummary>;

    expect(body.status).toBe(200);
    expect(body.data.totalRows).toBe(120);
    expect(body.data.products.created).toBe(111);
    expect(body.data.rejects.created).toBe(9);
    expect(body.data.users.created).toBe(2);
    expect(await db.dataSource.getRepository(Product).count()).toBe(111);
  });

  it('una segunda llamada no crea nada: la información no se duplica', async () => {
    const res = await request(server).post('/load').expect(200);
    const body = res.body as ApiResponse<LoadSummary>;

    expect(body.data.products).toEqual({ created: 0, existing: 111 });
    expect(body.data.categories).toEqual({ created: 0, existing: 5 });
    expect(await db.dataSource.getRepository(Product).count()).toBe(111);
  });
});
