import { Server } from 'http';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  INestApplication,
  NotFoundException,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsNotEmpty, IsString } from 'class-validator';
import request from 'supertest';
import { configureApp } from '../../app.setup';
import { ApiErrorResponse } from '../interfaces/api-response.interface';

class CreateItemDto {
  @IsString()
  @IsNotEmpty()
  name!: string;
}

@Controller('boom')
class BoomController {
  @Get('http')
  http(): never {
    throw new NotFoundException('El producto no existe');
  }

  @Get('forbidden')
  forbidden(): never {
    throw new ForbiddenException('Sin permisos');
  }

  @Get('error')
  error(): never {
    throw new Error('fallo inesperado');
  }

  @Get('string')
  string(): never {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw 'esto no es un Error';
  }

  @Get('null')
  nullValue(): never {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw null;
  }

  @Get('ok')
  ok(): { alive: boolean } {
    return { alive: true };
  }

  @Post('validate')
  validate(@Body() dto: CreateItemDto): CreateItemDto {
    return dto;
  }
}

describe('AllExceptionsFilter', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [BoomController],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  it('una HttpException conserva su código y su mensaje', async () => {
    const res = await request(server).get('/boom/http').expect(404);
    const body = res.body as ApiErrorResponse;
    expect(body).toEqual({
      status: 404,
      data: null,
      message: 'El producto no existe',
    });
  });

  it('un 403 también usa la envoltura de error', async () => {
    const res = await request(server).get('/boom/forbidden').expect(403);
    const body = res.body as ApiErrorResponse;
    expect(body).toEqual({ status: 403, data: null, message: 'Sin permisos' });
  });

  it('un Error inesperado devuelve 500 con el mensaje técnico y su detalle', async () => {
    const res = await request(server).get('/boom/error').expect(500);
    const body = res.body as ApiErrorResponse;
    expect(body.status).toBe(500);
    expect(body.data).toBeNull();
    expect(body.message).toBe('fallo inesperado');
    expect(body.detail).toContain('Error: fallo inesperado');
  });

  it('un valor lanzado que no es un Error devuelve 500 "Error desconocido"', async () => {
    const res = await request(server).get('/boom/string').expect(500);
    const body = res.body as ApiErrorResponse;
    expect(body).toEqual({
      status: 500,
      data: null,
      message: 'Error desconocido',
    });
  });

  it('lanzar null tampoco rompe la API', async () => {
    const res = await request(server).get('/boom/null').expect(500);
    const body = res.body as ApiErrorResponse;
    expect(body.message).toBe('Error desconocido');
  });

  it('la API sigue respondiendo después de los errores', async () => {
    const res = await request(server).get('/boom/ok').expect(200);
    expect(res.body).toEqual({ status: 200, data: { alive: true } });
  });

  it('los errores de validación salen con la envoltura de error y cada mensaje', async () => {
    const res = await request(server)
      .post('/boom/validate')
      .send({})
      .expect(400);
    const body = res.body as ApiErrorResponse;
    expect(body.status).toBe(400);
    expect(body.data).toBeNull();
    expect(body.message).toContain('name should not be empty');
    expect(body.message).toContain('name must be a string');
  });
});
