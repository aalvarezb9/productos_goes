import { readFileSync } from 'fs';
import { Server } from 'http';
import { join } from 'path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';
import { PostgresQueryRunner } from 'typeorm/driver/postgres/PostgresQueryRunner';
import { configureApp } from '../app.setup';
import { AuthModule } from '../auth/auth.module';
import {
  ApiErrorResponse,
  ApiResponse,
} from '../common/interfaces/api-response.interface';
import { buildDataSourceOptions } from '../database/data-source.options';
import {
  createTestDatabase,
  TestDatabase,
} from '../database/testing/test-database';
import { LoadService } from '../load/load.service';
import { ProductDto } from './dto/product.dto';
import { ProductsModule } from './products.module';

const SECRET = 'secreto-del-front';
const csv = readFileSync(
  join(__dirname, '..', '..', '..', 'data', 'productos.csv'),
  'utf8',
);
const UTC_WITHOUT_MILLIS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

describe('productos con los datos de la carga (PostgreSQL real)', () => {
  let db: TestDatabase;
  let app: INestApplication;
  let server: Server;
  let adminToken: string;
  let managerToken: string;
  let products: ProductDto[];

  async function login(username: string, password: string): Promise<string> {
    const res = await request(server)
      .get('/auth/login')
      .query({ username, password })
      .set('X-Jwt-Secret', SECRET)
      .expect(200);
    return (res.body as { accessToken: string }).accessToken;
  }

  const get = (path: string, token: string): request.Test =>
    request(server)
      .get(path)
      .set('X-Jwt-Secret', SECRET)
      .set('Authorization', `Bearer ${token}`);

  const byUpc = (upc: string): ProductDto => {
    const found = products.find((p) => p.upcCode === upc);
    if (!found) {
      throw new Error(`No se cargó el producto ${upc}`);
    }
    return found;
  };

  beforeAll(async () => {
    db = await createTestDatabase();
    await new LoadService(db.dataSource).load(csv);

    const moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          ...buildDataSourceOptions({ DATABASE_URL: db.url }),
          autoLoadEntities: true,
        }),
        AuthModule,
        ProductsModule,
      ],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    server = app.getHttpServer() as Server;

    adminToken = await login('admin@prueba.local', 'Admin123!');
    managerToken = await login('manager@prueba.local', 'Manager123!');
    const res = await get('/products', adminToken).expect(200);
    products = (res.body as ApiResponse<ProductDto[]>).data;
  });

  afterAll(async () => {
    await app.close();
    await db.drop();
  });

  describe('GET /products', () => {
    it('lista los 111 productos cargados', () => {
      expect(products).toHaveLength(111);
    });

    it('cada producto trae los campos que pide el enunciado', () => {
      for (const product of products) {
        expect(Object.keys(product).sort()).toEqual([
          'addedBy',
          'categoryCode',
          'dateAdded',
          'id',
          'modifiedBy',
          'subCategoryCode',
          'upcCode',
          'upcDescription',
          'updatedDate',
        ]);
      }
    });

    it('todos los upcCode tienen 12 dígitos', () => {
      expect(products.every((p) => /^\d{12}$/.test(p.upcCode))).toBe(true);
    });

    it('todas las fechas son UTC ISO 8601 sin milisegundos', () => {
      expect(
        products.every(
          (p) =>
            UTC_WITHOUT_MILLIS.test(p.dateAdded) &&
            UTC_WITHOUT_MILLIS.test(p.updatedDate),
        ),
      ).toBe(true);
    });

    it('un UPC con cero inicial vuelve con sus 12 dígitos', () => {
      const match = /^\d+,[^,]*,(0\d{11}),/m.exec(csv);
      expect(match).not.toBeNull();
      const upc = (match as RegExpExecArray)[1];
      expect(byUpc(upc).upcCode).toBe(upc);
    });

    it('viene ordenado por id', () => {
      const ids = products.map((p) => p.id);
      expect(ids).toEqual([...ids].sort((a, b) => a - b));
    });

    it('trae categoría y subcategoría de cada producto', () => {
      expect(byUpc('795106933306')).toMatchObject({
        upcDescription: 'Bebida Energizante Sin Azúcar 473ml Pack 6',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        dateAdded: '2025-11-26T17:03:38Z',
        updatedDate: '2025-11-30T17:03:38Z',
        addedBy: 'dhernandez',
        modifiedBy: 'kmartinez',
      });
    });

    it('refleja las normalizaciones de la carga', () => {
      expect(byUpc('863794026546').upcCode).toBe('863794026546');
      expect(byUpc('489638346573').dateAdded).toBe('2026-03-15T10:00:00Z');
      expect(byUpc('930103105183')).toMatchObject({
        upcDescription: 'Cereal Maíz Azucarado 500g, Pack 2',
        categoryCode: 'SNK',
        subCategoryCode: 'SNK-GAL',
      });
    });

    it('un producto sin descripción sale con upcDescription null', () => {
      expect(byUpc('276483503059').upcDescription).toBeNull();
    });

    it('el UPC 010433218194 (línea 24) es el producto legítimo con cero inicial, no el de la línea 32', () => {
      // La línea 32 trae 10433218194 (el mismo número sin el cero) para otro producto y se rechazó.
      expect(byUpc('010433218194').upcDescription).toBe('Agua Mineral 1.5L');
      expect(products.some((p) => p.upcCode === '10433218194')).toBe(false);
      expect(
        products.some((p) => p.upcDescription === 'Agua Mineral 1.5L Pack 6'),
      ).toBe(false);
    });

    it('el manager recibe exactamente lo mismo que el admin', async () => {
      const res = await get('/products', managerToken).expect(200);
      expect((res.body as ApiResponse<ProductDto[]>).data).toEqual(products);
    });

    it('se resuelve con una sola consulta a la base, sin N+1', async () => {
      const spy = jest.spyOn(PostgresQueryRunner.prototype, 'query');
      try {
        await get('/products', adminToken).expect(200);
        expect(spy).toHaveBeenCalledTimes(1);
      } finally {
        spy.mockRestore();
      }
    });

    it('sin token responde 401', async () => {
      await request(server)
        .get('/products')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
    });
  });

  describe('GET /products/:id', () => {
    it('el detalle es igual al elemento del listado', async () => {
      const first = products[0];
      const res = await get(`/products/${first.id}`, managerToken).expect(200);
      expect(res.body).toEqual({ status: 200, data: first });
    });

    it('se resuelve con una sola consulta a la base', async () => {
      const spy = jest.spyOn(PostgresQueryRunner.prototype, 'query');
      try {
        await get(`/products/${products[0].id}`, adminToken).expect(200);
        expect(spy).toHaveBeenCalledTimes(1);
      } finally {
        spy.mockRestore();
      }
    });

    it('un id que no existe responde 404', async () => {
      const res = await get('/products/999999', adminToken).expect(404);
      expect(res.body as ApiErrorResponse).toEqual({
        status: 404,
        data: null,
        message: 'El producto 999999 no existe',
      });
    });

    it('un id fuera del rango de la base responde 400, no 500', async () => {
      await get('/products/99999999999', adminToken).expect(400);
    });
  });
});
