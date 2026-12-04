import { Server } from 'http';
import { INestApplication } from '@nestjs/common';
import { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { verify } from 'jsonwebtoken';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { ApiErrorResponse } from '../common/interfaces/api-response.interface';
import { User } from '../database/entities/user.entity';
import { setupSwagger } from '../swagger.setup';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Role } from './enums/role.enum';
import { UsersRepository } from './users.repository';

const SECRET = 'secreto-del-front';

const admin = {
  id: 1,
  username: 'admin@prueba.local',
  password: 'Admin123!',
  role: Role.ADMIN,
} as User;

/** Un BigInt no se puede serializar a JSON, así que firmar su token falla de verdad. */
const unsignable = {
  ...admin,
  id: BigInt(1),
  username: 'roto@prueba.local',
} as unknown as User;

describe('AuthController GET /auth/login', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        AuthService,
        UsersRepository,
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOneBy: ({ username }: { username: string }) =>
              Promise.resolve(
                [admin, unsignable].find((u) => u.username === username) ??
                  null,
              ),
          },
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    setupSwagger(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  function login(query: string, secret: string | null = SECRET): request.Test {
    const call = request(server).get(`/auth/login?${query}`);
    return secret === null ? call : call.set('X-Jwt-Secret', secret);
  }

  it('credenciales válidas: 200 con { accessToken } sin la envoltura { status, data }', async () => {
    const res = await login(
      `username=${admin.username}&password=${encodeURIComponent(admin.password)}`,
    ).expect(200);

    expect(Object.keys(res.body as object)).toEqual(['accessToken']);
    const { accessToken } = res.body as { accessToken: string };
    expect(verify(accessToken, SECRET)).toMatchObject({ role: 'admin' });
  });

  it('el nombre del header no distingue mayúsculas de minúsculas', async () => {
    await request(server)
      .get(
        `/auth/login?username=${admin.username}&password=${encodeURIComponent(admin.password)}`,
      )
      .set('x-jwt-secret', SECRET)
      .expect(200);
  });

  it('usuario inexistente: 401 con la envoltura de error y el mensaje', async () => {
    const res = await login('username=nadie@prueba.local&password=x').expect(
      401,
    );
    expect(res.body as ApiErrorResponse).toEqual({
      status: 401,
      data: null,
      message: 'Usuario no existe',
    });
  });

  it('contraseña incorrecta: 401 con el mensaje', async () => {
    const res = await login(`username=${admin.username}&password=mala`).expect(
      401,
    );
    expect((res.body as ApiErrorResponse).message).toBe(
      'Contraseña incorrecta',
    );
  });

  it('sin el header X-Jwt-Secret: 400 que lo indica', async () => {
    const res = await login(
      `username=${admin.username}&password=${encodeURIComponent(admin.password)}`,
      null,
    ).expect(400);
    expect((res.body as ApiErrorResponse).message).toBe(
      'Falta el header X-Jwt-Secret',
    );
  });

  it('con el header vacío también es 400', async () => {
    await login(`username=${admin.username}&password=x`, '').expect(400);
  });

  it('sin username o sin password: 400 que indica qué campo falta', async () => {
    const noUser = await login('password=x').expect(400);
    expect((noUser.body as ApiErrorResponse).message).toContain('username');
    const noPassword = await login(`username=${admin.username}`).expect(400);
    expect((noPassword.body as ApiErrorResponse).message).toContain('password');
  });

  it('el endpoint queda documentado en Swagger', async () => {
    const res = await request(server).get('/api/docs-json').expect(200);
    const document = res.body as OpenAPIObject;
    const operation = document.paths['/auth/login'].get;

    expect(operation?.tags).toContain('Autenticación');
    expect(operation?.summary).toBeDefined();
    const parameters = (operation?.parameters ?? []) as { name: string }[];
    expect(parameters.map((p) => p.name)).toEqual(
      expect.arrayContaining(['username', 'password']),
    );
    expect(Object.keys(operation?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '400', '401', '500']),
    );
  });

  it('si falla la firma del token: 500 que indica el error en el login, con detalle técnico', async () => {
    const res = await login(
      `username=${unsignable.username}&password=${encodeURIComponent(unsignable.password)}`,
    ).expect(500);
    const body = res.body as ApiErrorResponse;

    expect(body.status).toBe(500);
    expect(body.data).toBeNull();
    expect(body.message).toContain('Error en el login');
    expect(body.detail).toContain('Error en el login');
  });
});
