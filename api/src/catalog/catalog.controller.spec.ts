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
import { Category } from '../database/entities/category.entity';
import { Subcategory } from '../database/entities/subcategory.entity';
import { setupSwagger } from '../swagger.setup';
import { CatalogController } from './catalog.controller';
import { CatalogRepository } from './catalog.repository';
import { CatalogService } from './catalog.service';

const SECRET = 'secreto-del-front';
const tokenOf = (role: Role, sub: number): string =>
  sign({ sub, role }, SECRET, { algorithm: 'HS256' });
const adminToken = tokenOf(Role.ADMIN, 1);
const managerToken = tokenOf(Role.MANAGER, 2);

const subcategories: Record<string, Subcategory[]> = {
  LAC: [
    { id: 1, code: 'LAC-LEC', categoryCode: 'LAC' } as Subcategory,
    { id: 2, code: 'LAC-YOG', categoryCode: 'LAC' } as Subcategory,
  ],
  VACIA: [],
};

describe('CatalogController', () => {
  let app: INestApplication;
  let server: Server;

  beforeAll(async () => {
    const repository = {
      findAllCategories: (): Promise<Category[]> =>
        Promise.resolve([
          { code: 'BEB', name: null } as Category,
          { code: 'LAC', name: null } as Category,
        ]),
      findSubcategoriesByCategory: (code: string): Promise<Subcategory[]> =>
        Promise.resolve(subcategories[code] ?? []),
      categoryExists: (code: string): Promise<boolean> =>
        Promise.resolve(code in subcategories),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [CatalogController],
      providers: [
        CatalogService,
        { provide: CatalogRepository, useValue: repository },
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

  describe('GET /categories', () => {
    it('el admin recibe la lista en { status, data }', async () => {
      const res = await request(server)
        .get('/categories')
        .set(as(adminToken))
        .expect(200);
      expect(res.body).toEqual({
        status: 200,
        data: [
          { code: 'BEB', name: null },
          { code: 'LAC', name: null },
        ],
      });
    });

    it('el manager también puede consultarla', async () => {
      await request(server)
        .get('/categories')
        .set(as(managerToken))
        .expect(200);
    });

    it('sin token responde 401', async () => {
      await request(server)
        .get('/categories')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
    });

    it('sin X-Jwt-Secret responde 400', async () => {
      await request(server).get('/categories').expect(400);
    });
  });

  describe('GET /categories/:categoryCode/subcategories', () => {
    it('devuelve las subcategorías de la categoría', async () => {
      const res = await request(server)
        .get('/categories/LAC/subcategories')
        .set(as(managerToken))
        .expect(200);
      expect(res.body).toEqual({
        status: 200,
        data: [
          { code: 'LAC-LEC', categoryCode: 'LAC' },
          { code: 'LAC-YOG', categoryCode: 'LAC' },
        ],
      });
    });

    it('acepta el código en minúsculas', async () => {
      const res = await request(server)
        .get('/categories/lac/subcategories')
        .set(as(adminToken))
        .expect(200);
      expect((res.body as { data: unknown[] }).data).toHaveLength(2);
    });

    it('una categoría sin subcategorías devuelve []', async () => {
      const res = await request(server)
        .get('/categories/VACIA/subcategories')
        .set(as(adminToken))
        .expect(200);
      expect(res.body).toEqual({ status: 200, data: [] });
    });

    it('una categoría inexistente responde 404 con la envoltura de error', async () => {
      const res = await request(server)
        .get('/categories/XXX/subcategories')
        .set(as(adminToken))
        .expect(404);
      expect(res.body as ApiErrorResponse).toEqual({
        status: 404,
        data: null,
        message: 'La categoría XXX no existe',
      });
    });

    it('un código demasiado largo responde 400', async () => {
      await request(server)
        .get(`/categories/${'A'.repeat(51)}/subcategories`)
        .set(as(adminToken))
        .expect(400);
    });

    it('sin token responde 401', async () => {
      await request(server)
        .get('/categories/LAC/subcategories')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
    });
  });

  it('los dos endpoints quedan documentados en Swagger', async () => {
    const res = await request(server).get('/api/docs-json').expect(200);
    const document = res.body as OpenAPIObject;

    const list = document.paths['/categories'].get;
    expect(list?.tags).toContain('Catálogo');
    expect(list?.security).toEqual(expect.arrayContaining([{ bearer: [] }]));
    expect(Object.keys(list?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '401']),
    );

    const subs = document.paths['/categories/{categoryCode}/subcategories'].get;
    expect(subs?.summary).toBeDefined();
    expect(Object.keys(subs?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '401', '404']),
    );
    expect(Object.keys(document.components?.schemas ?? {})).toEqual(
      expect.arrayContaining(['CategoryDto', 'SubcategoryDto']),
    );
  });
});
