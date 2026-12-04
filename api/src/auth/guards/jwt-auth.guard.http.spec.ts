import { Server } from 'http';
import { Body, Controller, Get, INestApplication, Post } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { IsString } from 'class-validator';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { configureApp } from '../../app.setup';
import { ApiErrorResponse } from '../../common/interfaces/api-response.interface';
import { Public } from '../decorators/public.decorator';
import { Role } from '../enums/role.enum';
import { JwtAuthGuard } from './jwt-auth.guard';

const SECRET = 'secreto-del-front';
const token = sign({ sub: 1, role: Role.ADMIN }, SECRET, {
  algorithm: 'HS256',
});

class CreateDto {
  @IsString()
  name!: string;

  /** El Front envía el token en el body; el DTO lo declara para que no se rechace. */
  @IsString()
  token!: string;
}

@Controller('things')
class ThingsController {
  @Get()
  list(): string[] {
    return ['a'];
  }

  @Post()
  create(@Body() dto: CreateDto): { name: string } {
    return { name: dto.name };
  }

  @Public()
  @Get('open')
  open(): { open: boolean } {
    return { open: true };
  }
}

describe('JwtAuthGuard como guard global (HTTP)', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ThingsController],
      providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  it('una ruta pública responde sin header ni token', async () => {
    const res = await request(server).get('/things/open').expect(200);
    expect(res.body).toEqual({ status: 200, data: { open: true } });
  });

  it('una ruta protegida sin X-Jwt-Secret: 400 con la envoltura de error', async () => {
    const res = await request(server).get('/things').expect(400);
    expect(res.body as ApiErrorResponse).toEqual({
      status: 400,
      data: null,
      message: 'Falta el header X-Jwt-Secret',
    });
  });

  it('sin token: 401', async () => {
    const res = await request(server)
      .get('/things')
      .set('X-Jwt-Secret', SECRET)
      .expect(401);
    expect((res.body as ApiErrorResponse).message).toBe('Falta el token');
  });

  it('con un token inválido: 401', async () => {
    const res = await request(server)
      .get('/things')
      .set('X-Jwt-Secret', SECRET)
      .set('Authorization', 'Bearer basura')
      .expect(401);
    expect((res.body as ApiErrorResponse).message).toBe('Token inválido');
  });

  it('con Authorization: Bearer válido: 200', async () => {
    const res = await request(server)
      .get('/things')
      .set('X-Jwt-Secret', SECRET)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(res.body).toEqual({ status: 200, data: ['a'] });
  });

  it('con el token en el body (crear): 201', async () => {
    const res = await request(server)
      .post('/things')
      .set('X-Jwt-Secret', SECRET)
      .send({ name: 'x', token })
      .expect(201);
    expect(res.body).toEqual({ status: 201, data: { name: 'x' } });
  });

  it('con un token del body firmado con otro secreto: 401', async () => {
    await request(server)
      .post('/things')
      .set('X-Jwt-Secret', 'otro-secreto')
      .send({ name: 'x', token })
      .expect(401);
  });
});
