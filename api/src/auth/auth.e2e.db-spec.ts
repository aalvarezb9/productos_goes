import { readFileSync } from 'fs';
import { Server } from 'http';
import { join } from 'path';
import { Controller, Get, INestApplication, Post } from '@nestjs/common';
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
import { Roles } from './decorators/roles.decorator';
import { Role } from './enums/role.enum';

const SECRET = 'secreto-del-front';
const csv = readFileSync(
  join(__dirname, '..', '..', '..', 'data', 'productos.csv'),
  'utf8',
);

/** Rutas de prueba protegidas por los guards globales que registra AuthModule. */
@Controller('probe')
class ProbeController {
  @Roles(Role.ADMIN, Role.MANAGER)
  @Get()
  read(): { ok: boolean } {
    return { ok: true };
  }

  @Roles(Role.ADMIN)
  @Post()
  write(): { ok: boolean } {
    return { ok: true };
  }
}

describe('GET /auth/login con los usuarios de la carga (PostgreSQL real)', () => {
  let db: TestDatabase;
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    db = await createTestDatabase();
    await new LoadService(db.dataSource).load(csv);

    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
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

  describe('guards globales de AuthModule con usuarios reales', () => {
    async function tokenOf(
      username: string,
      password: string,
    ): Promise<string> {
      const res = await login(username, password).expect(200);
      return (res.body as { accessToken: string }).accessToken;
    }

    it('el manager puede leer pero no escribir', async () => {
      const token = await tokenOf('manager@prueba.local', 'Manager123!');
      await request(server)
        .get('/probe')
        .set('X-Jwt-Secret', SECRET)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      await request(server)
        .post('/probe')
        .set('X-Jwt-Secret', SECRET)
        .send({ token })
        .expect(403);
    });

    it('el admin puede leer y escribir', async () => {
      const token = await tokenOf('admin@prueba.local', 'Admin123!');
      await request(server)
        .get('/probe')
        .set('X-Jwt-Secret', SECRET)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      await request(server)
        .post('/probe')
        .set('X-Jwt-Secret', SECRET)
        .send({ token })
        .expect(201);
    });

    it('sin token se rechaza con 401 antes de mirar el rol', async () => {
      await request(server)
        .post('/probe')
        .set('X-Jwt-Secret', SECRET)
        .send({})
        .expect(401);
    });

    it('el login sigue siendo público con los guards activos', async () => {
      await login('admin@prueba.local', 'Admin123!').expect(200);
    });
  });
});
