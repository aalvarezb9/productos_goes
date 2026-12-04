import { Server } from 'http';
import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { QueryFailedError } from 'typeorm';
import { configureApp } from '../app.setup';
import { Role } from '../auth/enums/role.enum';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UsersRepository } from '../auth/users.repository';
import {
  ApiErrorResponse,
  ApiResponse,
} from '../common/interfaces/api-response.interface';
import { Product } from '../database/entities/product.entity';
import { setupSwagger } from '../swagger.setup';
import { ProductDto } from './dto/product.dto';
import { ProductValues } from './interfaces/product-values.interface';
import { ProductsController } from './products.controller';
import { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';

const SECRET = 'secreto-del-front';
const tokenOf = (role: Role, sub: number): string =>
  sign({ sub, role }, SECRET, { algorithm: 'HS256' });
const adminToken = tokenOf(Role.ADMIN, 1);
const managerToken = tokenOf(Role.MANAGER, 2);

/** Subcategorías que existen: (categoría|subcategoría) -> id. */
const SUBCATEGORIES: Record<
  string,
  { id: number; category: string; code: string }
> = {
  'BEB|BEB-ENE': { id: 10, category: 'BEB', code: 'BEB-ENE' },
  'LAC|LAC-LEC': { id: 20, category: 'LAC', code: 'LAC-LEC' },
};

type Row = ProductValues & { id: number };

/** Repositorio en memoria que respeta la unicidad del UPC, con un producto sembrado. */
class InMemoryProducts {
  private readonly rows = new Map<number, Row>();
  private nextId = 2;

  constructor() {
    this.rows.set(1, {
      id: 1,
      upcCode: '795106933306',
      upcDescription: 'Bebida Energizante',
      subcategoryId: 10,
      dateAdded: new Date('2025-11-26T17:03:38.000Z'),
      updatedDate: new Date('2025-11-30T17:03:38.000Z'),
      addedBy: 'dhernandez',
      modifiedBy: 'kmartinez',
    });
  }

  findAll(): Promise<Product[]> {
    return Promise.resolve([...this.rows.keys()].map((id) => this.entity(id)));
  }

  findById(id: number): Promise<Product | null> {
    return Promise.resolve(this.rows.has(id) ? this.entity(id) : null);
  }

  findSubcategoryId(category: string, code: string): Promise<number | null> {
    return Promise.resolve(SUBCATEGORIES[`${category}|${code}`]?.id ?? null);
  }

  insert(values: ProductValues): Promise<number> {
    this.assertUnique(values.upcCode);
    const id = this.nextId++;
    this.rows.set(id, { ...values, id });
    return Promise.resolve(id);
  }

  deleteById(id: number): Promise<boolean> {
    return Promise.resolve(this.rows.delete(id));
  }

  update(id: number, values: ProductValues): Promise<void> {
    this.assertUnique(values.upcCode, id);
    this.rows.set(id, { ...values, id });
    return Promise.resolve();
  }

  private assertUnique(upcCode: string, ownId?: number): void {
    const clash = [...this.rows.values()].find(
      (r) => r.upcCode === upcCode && r.id !== ownId,
    );
    if (clash) {
      throw new QueryFailedError(
        'insert',
        [],
        Object.assign(new Error('duplicate key'), { code: '23505' }),
      );
    }
  }

  private entity(id: number): Product {
    const row = this.rows.get(id) as Row;
    const sub = Object.values(SUBCATEGORIES).find(
      (s) => s.id === row.subcategoryId,
    ) as { category: string; code: string };
    return {
      ...row,
      subcategory: { code: sub.code, categoryCode: sub.category },
    } as unknown as Product;
  }
}

const SEEDED = {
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

const NEW_UPC = '111111111111';
const OTHER_UPC = '222222222222';
const newBody = {
  upcCode: NEW_UPC,
  categoryCode: 'BEB',
  subCategoryCode: 'BEB-ENE',
};

describe('ProductsController', () => {
  let app: INestApplication;
  let server: Server;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        ProductsService,
        { provide: ProductsRepository, useValue: new InMemoryProducts() },
        {
          provide: UsersRepository,
          useValue: {
            findUsernameById: (): Promise<string> =>
              Promise.resolve('admin@prueba.local'),
          },
        },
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

  afterEach(async () => {
    await app.close();
  });

  const as = (token: string): Record<string, string> => ({
    'X-Jwt-Secret': SECRET,
    Authorization: `Bearer ${token}`,
  });

  const withSecret = (call: request.Test): request.Test =>
    call.set('X-Jwt-Secret', SECRET);

  const post = (body: object): request.Test =>
    withSecret(request(server).post('/products')).send(body);

  const create = async (overrides: object = {}): Promise<ProductDto> => {
    const res = await post({ ...newBody, token: adminToken, ...overrides });
    return (res.body as ApiResponse<ProductDto>).data;
  };

  describe('GET /products', () => {
    it('el admin recibe { status, data } con un arreglo de productos', async () => {
      const res = await request(server)
        .get('/products')
        .set(as(adminToken))
        .expect(200);
      expect(res.body).toEqual({ status: 200, data: [SEEDED] });
    });

    it('el manager recibe lo mismo', async () => {
      const res = await request(server)
        .get('/products')
        .set(as(managerToken))
        .expect(200);
      expect(res.body).toEqual({ status: 200, data: [SEEDED] });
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
      expect(res.body).toEqual({ status: 200, data: SEEDED });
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

  describe('POST /products', () => {
    it('el admin crea un producto con el token en el body: 201 con { status, data }', async () => {
      const res = await post({ ...newBody, token: adminToken }).expect(201);
      const body = res.body as ApiResponse<ProductDto>;

      expect(body.status).toBe(201);
      expect(body.data).toMatchObject({
        id: 2,
        upcCode: NEW_UPC,
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        upcDescription: null,
      });
    });

    it('también funciona con el token en Authorization, sin el campo token', async () => {
      await withSecret(request(server).post('/products'))
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newBody)
        .expect(201);
    });

    it('registra la auditoría tal como llega, en UTC ISO sin milisegundos', async () => {
      const res = await post({
        ...newBody,
        token: adminToken,
        upcDescription: 'Bebida',
        dateAdded: '2026-01-15T14:30:00Z',
        updatedDate: '2026-01-16T10:00:00Z',
        addedBy: 'mrivera',
        modifiedBy: 'jlopez',
      }).expect(201);

      expect((res.body as ApiResponse<ProductDto>).data).toMatchObject({
        upcDescription: 'Bebida',
        dateAdded: '2026-01-15T14:30:00Z',
        updatedDate: '2026-01-16T10:00:00Z',
        addedBy: 'mrivera',
        modifiedBy: 'jlopez',
      });
    });

    it('sin auditoría usa el usuario autenticado', async () => {
      const created = await create();
      expect(created.addedBy).toBe('admin@prueba.local');
      expect(created.modifiedBy).toBe('admin@prueba.local');
    });

    it('no devuelve el token en la respuesta', async () => {
      const res = await post({ ...newBody, token: adminToken }).expect(201);
      expect(JSON.stringify(res.body)).not.toContain(adminToken);
    });

    it('acepta los códigos en minúsculas: a y A son lo mismo', async () => {
      const res = await post({
        ...newBody,
        token: adminToken,
        categoryCode: 'beb',
        subCategoryCode: 'beb-ene',
      }).expect(201);
      expect((res.body as ApiResponse<ProductDto>).data).toMatchObject({
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
      });
    });

    it('el manager recibe 403 y no se crea nada', async () => {
      const res = await post({ ...newBody, token: managerToken }).expect(403);
      expect((res.body as ApiErrorResponse).status).toBe(403);

      const list = await request(server)
        .get('/products')
        .set(as(adminToken))
        .expect(200);
      expect((list.body as ApiResponse<ProductDto[]>).data).toHaveLength(1);
    });

    it('sin token responde 401 y sin X-Jwt-Secret responde 400', async () => {
      await post(newBody).expect(401);
      await request(server).post('/products').send(newBody).expect(400);
    });

    describe('validación (400)', () => {
      it.each(['upcCode', 'categoryCode', 'subCategoryCode'])(
        'sin %s indica qué campo es obligatorio',
        async (field) => {
          const body: Record<string, unknown> = {
            ...newBody,
            token: adminToken,
          };
          delete body[field];

          const res = await post(body).expect(400);

          expect((res.body as ApiErrorResponse).message).toContain(
            `${field} es obligatorio`,
          );
        },
      );

      it('un upcCode que no tiene 12 dígitos', async () => {
        const res = await post({
          ...newBody,
          token: adminToken,
          upcCode: '12345',
        }).expect(400);
        expect((res.body as ApiErrorResponse).message).toContain(
          'upcCode debe tener 12 dígitos numéricos',
        );
      });

      it('una fecha en otro formato', async () => {
        await post({
          ...newBody,
          token: adminToken,
          dateAdded: '15/01/2026 14:30',
        }).expect(400);
      });

      it('campos que no existen en el formulario, como id', async () => {
        await post({ ...newBody, token: adminToken, id: 99 }).expect(400);
        await post({ ...newBody, token: adminToken, extra: 'x' }).expect(400);
      });

      it('una subcategoría que no pertenece a la categoría', async () => {
        const res = await post({
          ...newBody,
          token: adminToken,
          subCategoryCode: 'LAC-LEC',
        }).expect(400);
        expect(res.body as ApiErrorResponse).toEqual({
          status: 400,
          data: null,
          message: 'La subcategoría LAC-LEC no pertenece a la categoría BEB',
        });
      });
    });

    describe('upcCode repetido (409)', () => {
      it('responde con la envoltura de error', async () => {
        await create();

        const res = await post({ ...newBody, token: adminToken }).expect(409);

        expect(res.body as ApiErrorResponse).toEqual({
          status: 409,
          data: null,
          message: `El upcCode ${NEW_UPC} ya existe`,
        });
      });

      it('también si coincide con un producto que ya estaba', async () => {
        await post({
          ...newBody,
          token: adminToken,
          upcCode: SEEDED.upcCode,
        }).expect(409);
      });
    });
  });

  describe.each(['put', 'patch'] as const)('%s /products/:id', (verb) => {
    const send = (id: number | string, body: object): request.Test =>
      withSecret(request(server)[verb](`/products/${id}`)).send(body);

    it('el admin actualiza el producto: 200 con el producto completo', async () => {
      const created = await create();

      const res = await send(created.id, {
        upcCode: '010433218194',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
        upcDescription: 'Leche',
        token: adminToken,
      }).expect(200);

      expect(res.body).toMatchObject({
        status: 200,
        data: {
          id: created.id,
          upcCode: '010433218194',
          categoryCode: 'LAC',
          subCategoryCode: 'LAC-LEC',
          upcDescription: 'Leche',
        },
      });
    });

    it('conserva dateAdded y addedBy originales si no vienen', async () => {
      const created = await create({
        dateAdded: '2026-01-15T14:30:00Z',
        addedBy: 'mrivera',
      });

      const res = await send(created.id, {
        ...newBody,
        token: adminToken,
      }).expect(200);

      expect((res.body as ApiResponse<ProductDto>).data).toMatchObject({
        dateAdded: '2026-01-15T14:30:00Z',
        addedBy: 'mrivera',
      });
    });

    it('el manager recibe 403', async () => {
      const created = await create();
      await send(created.id, { ...newBody, token: managerToken }).expect(403);
    });

    it('un id que no existe responde 404', async () => {
      const res = await send(99, { ...newBody, token: adminToken }).expect(404);
      expect((res.body as ApiErrorResponse).message).toBe(
        'El producto 99 no existe',
      );
    });

    it('un id inválido responde 400', async () => {
      await send('abc', { ...newBody, token: adminToken }).expect(400);
    });

    it('sin los campos obligatorios responde 400 también al editar', async () => {
      const created = await create();
      const res = await send(created.id, { token: adminToken }).expect(400);
      expect((res.body as ApiErrorResponse).message).toContain(
        'upcCode es obligatorio',
      );
    });

    it('si el upcCode ya lo usa otro producto responde 409', async () => {
      await create();
      const other = await create({ upcCode: OTHER_UPC });

      await send(other.id, { ...newBody, token: adminToken }).expect(409);
    });

    it('editar sin cambiar el upcCode no es un conflicto consigo mismo', async () => {
      const created = await create();
      await send(created.id, { ...newBody, token: adminToken }).expect(200);
    });
  });

  it('listar, consultar, crear, editar y eliminar quedan documentados en Swagger', async () => {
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

    const creation = document.paths['/products'].post;
    expect(creation?.summary).toBeDefined();
    expect(Object.keys(creation?.responses ?? {})).toEqual(
      expect.arrayContaining(['201', '400', '401', '403', '409']),
    );

    const removal = document.paths['/products/{id}/delete'].get;
    expect(removal?.summary).toBeDefined();
    expect(Object.keys(removal?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '400', '401', '403', '404']),
    );

    for (const verb of ['put', 'patch'] as const) {
      const operation = document.paths['/products/{id}'][verb];
      expect(operation?.summary).toBeDefined();
      expect(Object.keys(operation?.responses ?? {})).toEqual(
        expect.arrayContaining(['200', '400', '401', '403', '404', '409']),
      );
    }
    expect(Object.keys(document.components?.schemas ?? {})).toEqual(
      expect.arrayContaining(['ProductDto', 'SaveProductDto']),
    );
  });
  describe('GET /products/:id/delete', () => {
    const remove = (id: number | string, token: string): request.Test =>
      request(server).get(`/products/${id}/delete`).set(as(token));

    it('el admin lo elimina: 200 con { status, data: null } y desaparece del listado', async () => {
      const created = await create();

      const res = await remove(created.id, adminToken).expect(200);

      expect(res.body).toEqual({ status: 200, data: null });
      await request(server)
        .get(`/products/${created.id}`)
        .set(as(adminToken))
        .expect(404);
      const list = await request(server).get('/products').set(as(adminToken));
      expect((list.body as ApiResponse<ProductDto[]>).data).toEqual([SEEDED]);
    });

    it('sin body, el token va en Authorization', async () => {
      await remove(1, adminToken).expect(200);
    });

    it('el manager recibe 403 y el producto no se borra', async () => {
      const res = await remove(1, managerToken).expect(403);
      expect((res.body as ApiErrorResponse).status).toBe(403);
      await request(server).get('/products/1').set(as(adminToken)).expect(200);
    });

    it('un id que no existe responde 404 con la envoltura de error', async () => {
      const res = await remove(99, adminToken).expect(404);
      expect(res.body as ApiErrorResponse).toEqual({
        status: 404,
        data: null,
        message: 'El producto 99 no existe',
      });
    });

    it('eliminar dos veces: la segunda recibe 404', async () => {
      await remove(1, adminToken).expect(200);
      await remove(1, adminToken).expect(404);
    });

    it.each(['abc', '0', '-1', '1.5', '99999999999'])(
      'un id inválido (%s) responde 400, no 500',
      async (id) => {
        await remove(id, adminToken).expect(400);
      },
    );

    it('sin token responde 401 y sin X-Jwt-Secret responde 400', async () => {
      await request(server)
        .get('/products/1/delete')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
      await request(server).get('/products/1/delete').expect(400);
    });
  });
});
