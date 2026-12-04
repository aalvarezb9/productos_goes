import { Server } from 'http';
import {
  Body,
  Controller,
  Get,
  INestApplication,
  Param,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsNotEmpty, IsString } from 'class-validator';
import request from 'supertest';
import { configureApp } from '../../app.setup';
import { SkipEnvelope } from '../decorators/skip-envelope.decorator';
import { ApiResponse } from '../interfaces/api-response.interface';

interface Item {
  id: number;
  name: string;
}

class CreateItemDto {
  @IsString()
  @IsNotEmpty()
  name!: string;
}

const ITEMS: Item[] = [
  { id: 1, name: 'a' },
  { id: 2, name: 'b' },
];

@Controller('items')
class ItemsController {
  /** findAll / query: data es un arreglo de objetos JSON. */
  @Get()
  findAll(): Item[] {
    return ITEMS;
  }

  @Get('plain')
  @SkipEnvelope()
  plain(): { accessToken: string } {
    return { accessToken: 'token' };
  }

  /** Operación sin cuerpo, como un borrado. */
  @Get('empty')
  empty(): void {
    return;
  }

  /** getOne: data es un único objeto JSON. */
  @Get(':id')
  findOne(@Param('id') id: string): Item {
    return ITEMS[Number(id) - 1];
  }

  @Post()
  create(@Body() dto: CreateItemDto): CreateItemDto {
    return dto;
  }
}

describe('ResponseInterceptor y configuración global', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ItemsController],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await app.close();
  });

  it('findAll: data es un arreglo de objetos', async () => {
    const res = await request(server).get('/items').expect(200);
    const body = res.body as ApiResponse<Item[]>;
    expect(body).toEqual({ status: 200, data: ITEMS });
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('getOne: data es un único objeto', async () => {
    const res = await request(server).get('/items/2').expect(200);
    const body = res.body as ApiResponse<Item>;
    expect(body).toEqual({ status: 200, data: { id: 2, name: 'b' } });
    expect(Array.isArray(body.data)).toBe(false);
  });

  it('una operación sin cuerpo devuelve data nula', async () => {
    const res = await request(server).get('/items/empty').expect(200);
    const body = res.body as ApiResponse<null>;
    expect(body).toEqual({ status: 200, data: null });
  });

  it('usa el código HTTP real de la respuesta como status', async () => {
    const res = await request(server)
      .post('/items')
      .send({ name: 'x' })
      .expect(201);
    const body = res.body as ApiResponse<CreateItemDto>;
    expect(body).toEqual({ status: 201, data: { name: 'x' } });
  });

  it('no envuelve las rutas marcadas con @SkipEnvelope()', async () => {
    const res = await request(server).get('/items/plain').expect(200);
    expect(res.body).toEqual({ accessToken: 'token' });
  });

  it('el ValidationPipe rechaza un cuerpo sin los campos obligatorios', async () => {
    await request(server).post('/items').send({}).expect(400);
  });

  it('el ValidationPipe rechaza campos no declarados en el DTO', async () => {
    await request(server)
      .post('/items')
      .send({ name: 'x', extra: 'no permitido' })
      .expect(400);
  });
});
