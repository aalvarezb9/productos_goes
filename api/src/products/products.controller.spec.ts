import { Server } from 'http';
import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { configureApp } from '../app.setup';
import { Role } from '../auth/enums/role.enum';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApiErrorResponse } from '../common/interfaces/api-response.interface';
import { Product } from '../database/entities/product.entity';
import { setupSwagger } from '../swagger.setup';
import { ProductsController } from './products.controller';
import { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';

const SECRET = 'secreto-del-front';
const tokenOf = (role: Role, sub: number): string =>
  sign({ sub, role }, SECRET, { algorithm: 'HS256' });
const adminToken = tokenOf(Role.ADMIN, 1);
const managerToken = tokenOf(Role.MANAGER, 2);

const stored = {
  id: 1,
  upcCode: '795106933306',
  upcDescription: 'Bebida Energizante',
  subcategoryId: 10,
  subcategory: { id: 10, code: 'BEB-ENE', categoryCode: 'BEB' },
  dateAdded: new Date('2025-11-26T17:03:38.000Z'),
  updatedDate: new Date('2025-11-30T17:03:38.000Z'),
  addedBy: 'dhernandez',
  modifiedBy: 'kmartinez',
} as Product;

const expected = {
  id: 1,
  upcCode: '795106933306',
  upcDescription: 'Bebida Energizante',
  categoryCode: 'BEB',
  subCategoryCode: 'BEB-ENE',
  dateAdded: '2025-11-26T17:03:38Z',
  updatedDate: '2025-11-30T17:03:38Z',
  addedBy: 'dhernandez',
  modifiedBy: 'kmartinez',
};

describe('ProductsController', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const repository = {
      findAll: (): Promise<Product[]> => Promise.resolve([stored]),
      findById: (id: number): Promise<Product | null> =>
        Promise.resolve(id === 1 ? stored : null),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        ProductsService,
        { provide: ProductsRepository, useValue: repository },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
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

  const as = (token: string): Record<string, string> => ({
    'X-Jwt-Secret': SECRET,
    Authorization: `Bearer ${token}`,
  });

  describe('GET /products', () => {
    it('el admin recibe { status, data } con un arreglo de productos', async () => {
      const res = await request(server)
        .get('/products')
        .set(as(adminToken))
        .expect(200);
      expect(res.body).toEqual({ status: 200, data: [expected] });
    });

    it('el manager recibe lo mismo', async () => {
      const res = await request(server)
        .get('/products')
        .set(as(managerToken))
        .expect(200);
      expect(res.body).toEqual({ status: 200, data: [expected] });
    });

    it('sin token responde 401 y sin X-Jwt-Secret responde 400', async () => {
      await request(server)
        .get('/products')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
      await request(server).get('/products').expect(400);
    });
  });

  describe('GET /products/:id', () => {
    it('devuelve un único objeto, no un arreglo', async () => {
      const res = await request(server)
        .get('/products/1')
        .set(as(managerToken))
        .expect(200);
      expect(res.body).toEqual({ status: 200, data: expected });
    });

    it('un id que no existe responde 404 con la envoltura de error', async () => {
      const res = await request(server)
        .get('/products/99')
        .set(as(adminToken))
        .expect(404);
      expect(res.body as ApiErrorResponse).toEqual({
        status: 404,
        data: null,
        message: 'El producto 99 no existe',
      });
    });

    it.each(['abc', '0', '-1', '1.5', '99999999999'])(
      'un id inválido (%s) responde 400, no 500',
      async (id) => {
        await request(server)
          .get(`/products/${id}`)
          .set(as(adminToken))
          .expect(400);
      },
    );

    it('sin token responde 401', async () => {
      await request(server)
        .get('/products/1')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
    });
  });

  it('los dos endpoints quedan documentados en Swagger', async () => {
    const res = await request(server).get('/api/docs-json').expect(200);
    const document = res.body as OpenAPIObject;

    const list = document.paths['/products'].get;
    expect(list?.tags).toContain('Productos');
    expect(list?.security).toEqual(expect.arrayContaining([{ bearer: [] }]));
    expect(Object.keys(list?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '401']),
    );

    const detail = document.paths['/products/{id}'].get;
    expect(detail?.summary).toBeDefined();
    expect(Object.keys(detail?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '400', '401', '404']),
    );
    expect(Object.keys(document.components?.schemas ?? {})).toContain(
      'ProductDto',
    );
  });
});
