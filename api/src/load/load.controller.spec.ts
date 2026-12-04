import { Server } from 'http';
import { INestApplication } from '@nestjs/common';
import { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { ApiErrorResponse } from '../common/interfaces/api-response.interface';
import { setupSwagger } from '../swagger.setup';
import { InitialLoadService } from './initial-load.service';
import { LoadSummary } from './interfaces/load-summary.interface';
import { LoadController } from './load.controller';

const summary: LoadSummary = {
  totalRows: 120,
  categories: { created: 5, existing: 0 },
  subcategories: { created: 17, existing: 0 },
  products: { created: 111, existing: 0 },
  rejects: { created: 9, existing: 0 },
  users: { created: 2, existing: 0 },
  normalized: [],
  rejected: [],
};

describe('LoadController', () => {
  let app: INestApplication;
  let server: Server;
  const run = jest.fn<Promise<LoadSummary>, []>();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [LoadController],
      providers: [{ provide: InitialLoadService, useValue: { run } }],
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

  beforeEach(() => {
    run.mockReset();
  });

  it('POST /load ejecuta la carga sin token y devuelve el resumen en { status, data }', async () => {
    run.mockResolvedValue(summary);

    const res = await request(server).post('/load').expect(200);

    expect(res.body).toEqual({ status: 200, data: summary });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('un fallo de la carga se informa con la envoltura de error y el detalle técnico', async () => {
    run.mockRejectedValue(new Error('No se encontró el CSV en /x.csv'));

    const res = await request(server).post('/load').expect(500);
    const body = res.body as ApiErrorResponse;

    expect(body.status).toBe(500);
    expect(body.message).toBe('No se encontró el CSV en /x.csv');
    expect(body.detail).toContain('Error: No se encontró el CSV');
  });

  it('el endpoint queda documentado en Swagger con la respuesta envuelta', async () => {
    const res = await request(server).get('/api/docs-json').expect(200);
    const document = res.body as OpenAPIObject;
    const operation = document.paths['/load'].post;

    expect(operation?.summary).toBeDefined();
    expect(operation?.tags).toContain('Carga inicial');
    expect(Object.keys(operation?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '500']),
    );
    expect(Object.keys(document.components?.schemas ?? {})).toEqual(
      expect.arrayContaining(['LoadSummaryDto', 'LoadCountsDto']),
    );
  });
});
