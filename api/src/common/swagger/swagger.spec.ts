import { Server } from 'http';
import { Controller, Get, INestApplication, Post } from '@nestjs/common';
import { ApiProperty, OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../../app.setup';
import { setupSwagger } from '../../swagger.setup';
import {
  ApiEmptyEnvelope,
  ApiEnvelope,
  ApiErrorEnvelope,
} from './api-envelope.decorator';

class ItemDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;
}

@Controller('items')
class ItemsController {
  @Get()
  @ApiEnvelope(ItemDto, { isArray: true })
  findAll(): ItemDto[] {
    return [];
  }

  @Get(':id')
  @ApiEnvelope(ItemDto)
  @ApiErrorEnvelope(404, 'El item no existe')
  findOne(): ItemDto {
    return { id: 1, name: 'a' };
  }

  @Get(':id/delete')
  @ApiEmptyEnvelope('El item se eliminó')
  remove(): void {
    return;
  }

  @Post()
  @ApiEnvelope(ItemDto, { status: 201 })
  create(): ItemDto {
    return { id: 1, name: 'a' };
  }
}

/** Vistas mínimas del documento OpenAPI: el paquete no exporta sus tipos internos. */
interface SchemaLike {
  $ref?: string;
  allOf?: object[];
}

interface ResponseLike {
  description?: string;
  content?: Record<string, { schema: SchemaLike }>;
}

interface OperationLike {
  responses: Record<string, ResponseLike>;
}

function responseOf(
  document: OpenAPIObject,
  path: string,
  method: 'get' | 'post',
  code: string,
): ResponseLike {
  const operation = document.paths[path][method] as unknown as OperationLike;
  return operation.responses[code];
}

function schemaOf(response: ResponseLike): SchemaLike {
  return response.content?.['application/json'].schema ?? {};
}

describe('Swagger', () => {
  let app: INestApplication;
  let server: Server;
  let document: OpenAPIObject;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ItemsController],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    setupSwagger(app);
    await app.init();
    server = app.getHttpServer() as Server;

    const res = await request(server).get('/api/docs-json').expect(200);
    document = res.body as OpenAPIObject;
  });

  afterAll(async () => {
    await app.close();
  });

  it('sirve la interfaz de Swagger en /api/docs', async () => {
    const res = await request(server).get('/api/docs').expect(200);
    expect(res.text.toLowerCase()).toContain('swagger');
  });

  it('describe la API con título y versión', () => {
    expect(document.info.title).toBe('API Catálogo de Productos UPC');
    expect(document.info.version).toBe('1.0');
  });

  it('declara el esquema Bearer y la cabecera X-Jwt-Secret', () => {
    const schemes = document.components?.securitySchemes;
    expect(schemes?.bearer).toMatchObject({ type: 'http', scheme: 'bearer' });
    expect(schemes?.['X-Jwt-Secret']).toMatchObject({
      type: 'apiKey',
      in: 'header',
      name: 'X-Jwt-Secret',
    });
  });

  it('exige X-Jwt-Secret en todas las operaciones', () => {
    expect(document.security).toContainEqual({ 'X-Jwt-Secret': [] });
  });

  it('findAll se documenta como { status, data: arreglo de objetos }', () => {
    const schema = schemaOf(responseOf(document, '/items', 'get', '200'));
    expect(schema.allOf?.[0]).toEqual({
      $ref: '#/components/schemas/ApiResponseDto',
    });
    expect(schema.allOf?.[1]).toEqual({
      properties: {
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/ItemDto' },
        },
      },
    });
  });

  it('getOne se documenta como { status, data: objeto }', () => {
    const schema = schemaOf(responseOf(document, '/items/{id}', 'get', '200'));
    expect(schema.allOf?.[1]).toEqual({
      properties: { data: { $ref: '#/components/schemas/ItemDto' } },
    });
  });

  it('permite documentar otro código de éxito', () => {
    expect(responseOf(document, '/items', 'post', '201')).toBeDefined();
  });

  it('documenta los errores con la envoltura de error', () => {
    const response = responseOf(document, '/items/{id}', 'get', '404');
    expect(response.description).toBe('El item no existe');
    expect(schemaOf(response)).toEqual({
      $ref: '#/components/schemas/ApiErrorResponseDto',
    });
  });

  it('publica los esquemas de la envoltura y del modelo', () => {
    const schemas = document.components?.schemas ?? {};
    expect(Object.keys(schemas)).toEqual(
      expect.arrayContaining([
        'ApiResponseDto',
        'ApiErrorResponseDto',
        'ItemDto',
      ]),
    );
  });
  it('una respuesta sin cuerpo se documenta con data nula', () => {
    const response = responseOf(document, '/items/{id}/delete', 'get', '200');
    expect(response.description).toBe('El item se eliminó');
    expect(schemaOf(response).allOf?.[1]).toEqual({
      properties: { data: { type: 'object', nullable: true, example: null } },
    });
  });
});
