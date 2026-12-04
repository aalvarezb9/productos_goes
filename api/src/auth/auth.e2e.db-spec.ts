import { readFileSync } from 'fs';
import { Server } from 'http';
import { join } from 'path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtPayload as StandardClaims, verify } from 'jsonwebtoken';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { ApiErrorResponse } from '../common/interfaces/api-response.interface';
import { buildDataSourceOptions } from '../database/data-source.options';
import {
  createTestDatabase,
  TestDatabase,
} from '../database/testing/test-database';
import { LoadService } from '../load/load.service';
import { AuthModule } from './auth.module';

const SECRET = 'secreto-del-front';
const csv = readFileSync(
  join(__dirname, '..', '..', '..', 'data', 'productos.csv'),
  'utf8',
);

describe('GET /auth/login con los usuarios de la carga (PostgreSQL real)', () => {
  let db: TestDatabase;
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    db = await createTestDatabase();
    await new LoadService(db.dataSource).load(csv);

    const moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          ...buildDataSourceOptions({ DATABASE_URL: db.url }),
          autoLoadEntities: true,
        }),
        AuthModule,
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

  function login(username: string, password: string): request.Test {
    return request(server)
      .get('/auth/login')
      .query({ username, password })
      .set('X-Jwt-Secret', SECRET);
  }

  it('el admin inicia sesión y su token lleva el rol admin', async () => {
    const res = await login('admin@prueba.local', 'Admin123!').expect(200);
    const { accessToken } = res.body as { accessToken: string };
    const claims = verify(accessToken, SECRET, { algorithms: ['HS256'] });
    expect(claims).toMatchObject({ role: 'admin' });
    expect(claims).not.toHaveProperty('exp');
  });

  it('el manager inicia sesión y su token lleva el rol manager', async () => {
    const res = await login('manager@prueba.local', 'Manager123!').expect(200);
    const { accessToken } = res.body as { accessToken: string };
    expect(verify(accessToken, SECRET)).toMatchObject({ role: 'manager' });
  });

  it('el token de cada usuario identifica a ese usuario', async () => {
    const admin = await login('admin@prueba.local', 'Admin123!').expect(200);
    const manager = await login('manager@prueba.local', 'Manager123!').expect(
      200,
    );
    const adminClaims = verify(
      (admin.body as { accessToken: string }).accessToken,
      SECRET,
    ) as StandardClaims;
    const managerClaims = verify(
      (manager.body as { accessToken: string }).accessToken,
      SECRET,
    ) as StandardClaims;
    expect(adminClaims.sub).toBeDefined();
    expect(adminClaims.sub).not.toBe(managerClaims.sub);
  });

  it('un usuario inexistente recibe 401 "Usuario no existe"', async () => {
    const res = await login('nadie@prueba.local', 'x').expect(401);
    expect((res.body as ApiErrorResponse).message).toBe('Usuario no existe');
  });

  it('una contraseña incorrecta recibe 401 "Contraseña incorrecta"', async () => {
    const res = await login('admin@prueba.local', 'admin123!').expect(401);
    expect((res.body as ApiErrorResponse).message).toBe(
      'Contraseña incorrecta',
    );
  });
});
