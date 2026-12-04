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
import { Product } from '../database/entities/product.entity';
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

/*
 * Una sola base y una sola aplicación para todo el archivo. Los bloques de
 * lectura van primero porque parten del estado exacto que deja la carga
 * (111 productos); los de escritura van después y añaden o editan productos.
 */
describe('productos (PostgreSQL real)', () => {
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

  const post = (body: object): request.Test =>
    request(server).post('/products').set('X-Jwt-Secret', SECRET).send(body);

  const edit = (
    verb: 'put' | 'patch',
    id: number,
    body: object,
  ): request.Test =>
    request(server)
      [verb](`/products/${id}`)
      .set('X-Jwt-Secret', SECRET)
      .send(body);

  const countProducts = (): Promise<number> =>
    db.dataSource.getRepository(Product).count();

  const dataOf = (res: request.Response): ProductDto =>
    (res.body as ApiResponse<ProductDto>).data;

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
    const list = await get('/products', adminToken).expect(200);
    products = (list.body as ApiResponse<ProductDto[]>).data;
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

  describe('POST /products', () => {
    it('crea un producto nuevo y se puede consultar', async () => {
      const before = await countProducts();

      const res = await post({
        upcCode: '111111111111',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        upcDescription: 'Producto nuevo',
        token: adminToken,
      }).expect(201);

      const created = dataOf(res);
      expect(created).toMatchObject({
        upcCode: '111111111111',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        upcDescription: 'Producto nuevo',
      });
      expect(await countProducts()).toBe(before + 1);
      expect(
        dataOf(await get(`/products/${created.id}`, adminToken).expect(200)),
      ).toEqual(created);
    });

    it('guarda la auditoría exactamente como llega', async () => {
      const res = await post({
        upcCode: '222222222222',
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
        dateAdded: '2026-01-15T14:30:00Z',
        updatedDate: '2026-01-16T10:00:00Z',
        addedBy: 'mrivera',
        modifiedBy: 'jlopez',
        token: adminToken,
      }).expect(201);

      const stored = await db.dataSource
        .getRepository(Product)
        .findOneByOrFail({ upcCode: '222222222222' });
      expect(stored.dateAdded.toISOString()).toBe('2026-01-15T14:30:00.000Z');
      expect(stored.updatedDate.toISOString()).toBe('2026-01-16T10:00:00.000Z');
      expect(stored.addedBy).toBe('mrivera');
      expect(stored.modifiedBy).toBe('jlopez');
      expect(dataOf(res).dateAdded).toBe('2026-01-15T14:30:00Z');
    });

    it('sin auditoría usa la fecha actual y el usuario autenticado', async () => {
      const before = Date.now();
      const res = await post({
        upcCode: '333333333333',
        categoryCode: 'PAN',
        subCategoryCode: 'PAN-DUL',
        token: adminToken,
      }).expect(201);

      const created = dataOf(res);
      expect(created.addedBy).toBe('admin@prueba.local');
      expect(created.modifiedBy).toBe('admin@prueba.local');
      expect(new Date(created.dateAdded).getTime()).toBeGreaterThanOrEqual(
        before - 1000,
      );
    });

    it('un UPC con ceros iniciales se guarda como número y vuelve con 12 dígitos', async () => {
      const res = await post({
        upcCode: '000000000001',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        token: adminToken,
      }).expect(201);
      expect(dataOf(res).upcCode).toBe('000000000001');
      const [row] = await db.dataSource.query<{ upc_code: string }[]>(
        `select upc_code::text from products where id = ${dataOf(res).id}`,
      );
      expect(row.upc_code).toBe('1');
    });

    it('acepta categoría y subcategoría en minúsculas', async () => {
      const res = await post({
        upcCode: '444444444444',
        categoryCode: 'lim',
        subCategoryCode: 'lim-des',
        token: adminToken,
      }).expect(201);
      expect(dataOf(res)).toMatchObject({
        categoryCode: 'LIM',
        subCategoryCode: 'LIM-DES',
      });
    });

    it('un upcCode que ya existe responde 409 y no crea nada', async () => {
      const before = await countProducts();

      const res = await post({
        upcCode: '795106933306',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        token: adminToken,
      }).expect(409);

      expect(res.body as ApiErrorResponse).toEqual({
        status: 409,
        data: null,
        message: 'El upcCode 795106933306 ya existe',
      });
      expect(await countProducts()).toBe(before);
    });

    it('un UPC con cero inicial que ya existe (línea 24 del CSV) también es un duplicado', async () => {
      await post({
        upcCode: '010433218194',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-AGU',
        token: adminToken,
      }).expect(409);
    });

    it('el mismo UPC sin el cero inicial (11 dígitos) se rechaza por formato', async () => {
      await post({
        upcCode: '10433218194',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-AGU',
        token: adminToken,
      }).expect(400);
    });

    it('dos peticiones simultáneas con el mismo UPC: una crea y la otra recibe 409', async () => {
      const body = {
        upcCode: '555555555555',
        categoryCode: 'SNK',
        subCategoryCode: 'SNK-GAL',
        token: adminToken,
      };

      const results = await Promise.all([post(body), post(body)]);

      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(
        await db.dataSource
          .getRepository(Product)
          .countBy({ upcCode: '555555555555' }),
      ).toBe(1);
    });

    it('una subcategoría que no pertenece a la categoría responde 400 y no crea nada', async () => {
      const before = await countProducts();

      const res = await post({
        upcCode: '666666666666',
        categoryCode: 'BEB',
        subCategoryCode: 'LAC-LEC',
        token: adminToken,
      }).expect(400);

      expect((res.body as ApiErrorResponse).message).toBe(
        'La subcategoría LAC-LEC no pertenece a la categoría BEB',
      );
      expect(await countProducts()).toBe(before);
    });

    it('una categoría inexistente también responde 400', async () => {
      await post({
        upcCode: '777777777777',
        categoryCode: 'XXX',
        subCategoryCode: 'XXX-UNO',
        token: adminToken,
      }).expect(400);
    });

    it('el manager recibe 403 y no se crea nada', async () => {
      const before = await countProducts();
      await post({
        upcCode: '888888888888',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        token: managerToken,
      }).expect(403);
      expect(await countProducts()).toBe(before);
    });
  });

  describe.each(['put', 'patch'] as const)('%s /products/:id', (verb) => {
    /** Cada verbo usa su propio rango de UPC para que los casos no se pisen. */
    const upc = (suffix: string): string =>
      `${verb === 'put' ? '91' : '92'}${suffix}`;

    async function newProduct(upcCode: string): Promise<ProductDto> {
      const res = await post({
        upcCode,
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        upcDescription: 'Original',
        dateAdded: '2026-01-15T14:30:00Z',
        addedBy: 'mrivera',
        token: adminToken,
      }).expect(201);
      return dataOf(res);
    }

    const current = async (id: number): Promise<ProductDto> =>
      dataOf(await get(`/products/${id}`, adminToken).expect(200));

    it('actualiza el producto y conserva dateAdded y addedBy', async () => {
      const created = await newProduct(upc('0000000001'));

      const res = await edit(verb, created.id, {
        upcCode: created.upcCode,
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
        upcDescription: 'Editado',
        token: adminToken,
      }).expect(200);

      expect(dataOf(res)).toMatchObject({
        id: created.id,
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
        upcDescription: 'Editado',
        dateAdded: '2026-01-15T14:30:00Z',
        addedBy: 'mrivera',
        modifiedBy: 'admin@prueba.local',
      });
      expect(await current(created.id)).toEqual(dataOf(res));
    });

    it('si el nuevo upcCode ya lo usa otro producto responde 409 y no cambia nada', async () => {
      const created = await newProduct(upc('0000000002'));

      await edit(verb, created.id, {
        upcCode: '795106933306',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        token: adminToken,
      }).expect(409);

      expect(await current(created.id)).toEqual(created);
    });

    it('una subcategoría ajena a la categoría responde 400 y no cambia nada', async () => {
      const created = await newProduct(upc('0000000003'));

      await edit(verb, created.id, {
        upcCode: created.upcCode,
        categoryCode: 'BEB',
        subCategoryCode: 'LAC-LEC',
        token: adminToken,
      }).expect(400);

      expect(await current(created.id)).toEqual(created);
    });

    it('un id que no existe responde 404', async () => {
      await edit(verb, 999999, {
        upcCode: upc('0000000004'),
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        token: adminToken,
      }).expect(404);
    });

    it('el manager recibe 403 y el producto no cambia', async () => {
      const created = await newProduct(upc('0000000005'));

      await edit(verb, created.id, {
        upcCode: created.upcCode,
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-LEC',
        token: managerToken,
      }).expect(403);

      expect(await current(created.id)).toEqual(created);
    });
  });
  describe('GET /products/:id/delete', () => {
    const remove = (id: number, token: string): request.Test =>
      get(`/products/${id}/delete`, token);

    async function newProduct(upcCode: string): Promise<ProductDto> {
      const res = await post({
        upcCode,
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        token: adminToken,
      }).expect(201);
      return dataOf(res);
    }

    it('borra físicamente el producto: la fila desaparece de la base', async () => {
      const created = await newProduct('930000000001');
      const before = await countProducts();

      const res = await remove(created.id, adminToken).expect(200);

      expect(res.body).toEqual({ status: 200, data: null });
      expect(await countProducts()).toBe(before - 1);
      expect(
        await db.dataSource.getRepository(Product).countBy({ id: created.id }),
      ).toBe(0);
      await get(`/products/${created.id}`, adminToken).expect(404);
    });

    it('libera el UPC: se puede volver a crear un producto con ese código', async () => {
      const created = await newProduct('930000000002');
      await remove(created.id, adminToken).expect(200);

      await newProduct('930000000002');
    });

    it('solo borra el producto indicado y no toca los demás', async () => {
      const keep = await newProduct('930000000003');
      const drop = await newProduct('930000000004');

      await remove(drop.id, adminToken).expect(200);

      expect(
        dataOf(await get(`/products/${keep.id}`, adminToken).expect(200)),
      ).toEqual(keep);
    });

    it('el manager recibe 403 y el producto sigue en la base', async () => {
      const created = await newProduct('930000000005');

      await remove(created.id, managerToken).expect(403);

      expect(
        dataOf(await get(`/products/${created.id}`, adminToken).expect(200)),
      ).toEqual(created);
    });

    it('un id que no existe responde 404', async () => {
      const res = await remove(999999, adminToken).expect(404);
      expect(res.body as ApiErrorResponse).toEqual({
        status: 404,
        data: null,
        message: 'El producto 999999 no existe',
      });
    });

    it('eliminar dos veces: la segunda recibe 404', async () => {
      const created = await newProduct('930000000006');
      await remove(created.id, adminToken).expect(200);
      await remove(created.id, adminToken).expect(404);
    });

    it('un id fuera del rango de la base responde 400, no 500', async () => {
      await get('/products/99999999999/delete', adminToken).expect(400);
    });

    it('se resuelve con una sola operación en la base', async () => {
      const created = await newProduct('930000000007');
      const spy = jest.spyOn(PostgresQueryRunner.prototype, 'query');
      try {
        await remove(created.id, adminToken).expect(200);
        expect(spy).toHaveBeenCalledTimes(1);
      } finally {
        spy.mockRestore();
      }
    });
  });
});
