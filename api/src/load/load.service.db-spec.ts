import { readFileSync } from 'fs';
import { join } from 'path';
import { Role } from '../auth/enums/role.enum';
import { Category } from '../database/entities/category.entity';
import { LoadReject } from '../database/entities/load-reject.entity';
import { Product } from '../database/entities/product.entity';
import { Subcategory } from '../database/entities/subcategory.entity';
import { User } from '../database/entities/user.entity';
import {
  createTestDatabase,
  TestDatabase,
} from '../database/testing/test-database';
import { LoadSummary } from './interfaces/load-summary.interface';
import { SeedUser } from './default-users';
import { LoadService } from './load.service';

const csv = readFileSync(
  join(__dirname, '..', '..', '..', 'data', 'productos.csv'),
  'utf8',
);

async function countAll(db: TestDatabase): Promise<Record<string, number>> {
  const { dataSource } = db;
  return {
    categories: await dataSource.getRepository(Category).count(),
    subcategories: await dataSource.getRepository(Subcategory).count(),
    products: await dataSource.getRepository(Product).count(),
    rejects: await dataSource.getRepository(LoadReject).count(),
    users: await dataSource.getRepository(User).count(),
  };
}

describe('LoadService (PostgreSQL real)', () => {
  let db: TestDatabase;
  let service: LoadService;
  let first: LoadSummary;
  let second: LoadSummary;
  let afterFirst: Record<string, number>;

  beforeAll(async () => {
    db = await createTestDatabase();
    service = new LoadService(db.dataSource);
    first = await service.load(csv);
    afterFirst = await countAll(db);
    second = await service.load(csv);
  });

  afterAll(async () => {
    await db.drop();
  });

  describe('primera carga', () => {
    it('resume lo que se creó: 5 categorías, 17 subcategorías y 111 productos', () => {
      expect(first.totalRows).toBe(120);
      expect(first.categories.created).toBe(5);
      expect(first.subcategories.created).toBe(17);
      expect(first.products.created).toBe(111);
      expect(first.rejects.created).toBe(9);
      expect(first.users.created).toBe(2);
    });

    it('productos cargados + filas rechazadas = 120', () => {
      expect(first.products.created + first.rejects.created).toBe(
        first.totalRows,
      );
    });

    it('la base queda con esas mismas cantidades', () => {
      expect(afterFirst).toEqual({
        categories: 5,
        subcategories: 17,
        products: 111,
        rejects: 9,
        users: 2,
      });
    });

    it('detalla las filas normalizadas con cada cambio', () => {
      expect(first.normalized.map((n) => n.line)).toEqual([54, 62, 106, 116]);
      const line62 = first.normalized.find((n) => n.line === 62);
      expect(line62?.changes).toEqual([
        { field: 'CategoryCode', from: 'lac', to: 'LAC' },
        { field: 'SubCategoryCode', from: 'lac-yog', to: 'LAC-YOG' },
      ]);
    });

    it('detalla las filas rechazadas con su línea, su motivo y su texto original', () => {
      expect(first.rejected.map((r) => r.line)).toEqual([
        11, 17, 32, 39, 45, 81, 86, 91, 101,
      ]);
      const line101 = first.rejected.find((r) => r.line === 101);
      expect(line101?.reason).toBe('DateAdded inválida');
      expect(line101?.rawLine).toContain('2026-02-30T10:00:00Z');
    });

    it('guarda las filas rechazadas en load_rejects con su línea original', async () => {
      const reject = await db.dataSource
        .getRepository(LoadReject)
        .findOneByOrFail({ rowNumber: 32 });
      expect(reject.reason).toBe('UpcCode de 11 dígitos (se esperan 12)');
      expect(reject.rawLine).toBe(
        '103,Agua Mineral 1.5L Pack 6,10433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
      );
    });
  });

  describe('datos cargados', () => {
    it('cada producto pertenece a una subcategoría de su categoría', async () => {
      const rows = await db.dataSource.query<{ n: string }[]>(
        `select count(*)::text as n
         from products p
         join subcategories s on s.id = p.subcategory_id
         join categories c on c.code = s.category_code`,
      );
      expect(rows[0].n).toBe('111');
    });

    it('la línea 62 queda bajo LAC / LAC-YOG, sin crear códigos en minúsculas', async () => {
      const product = await db.dataSource.getRepository(Product).findOneOrFail({
        where: { upcCode: upcOfLine(62) },
        relations: { subcategory: true },
      });
      expect(product.subcategory.categoryCode).toBe('LAC');
      expect(product.subcategory.code).toBe('LAC-YOG');
      const lowercase = await db.dataSource.query<{ n: string }[]>(
        `select count(*)::text as n from categories where code <> upper(code)`,
      );
      expect(lowercase[0].n).toBe('0');
    });

    it('la línea 116 conserva la descripción completa', async () => {
      const product = await db.dataSource
        .getRepository(Product)
        .findOneByOrFail({ upcCode: '930103105183' });
      expect(product.upcDescription).toBe('Cereal Maíz Azucarado 500g, Pack 2');
    });

    it('la línea 76 se carga con la descripción vacía', async () => {
      const product = await db.dataSource
        .getRepository(Product)
        .findOneByOrFail({ upcCode: '276483503059' });
      expect(product.upcDescription).toBeNull();
    });

    it('guarda la auditoría tal como viene en el CSV', async () => {
      const product = await db.dataSource
        .getRepository(Product)
        .findOneByOrFail({ upcCode: '795106933306' });
      expect(product.addedBy).toBe('dhernandez');
      expect(product.modifiedBy).toBe('kmartinez');
      expect(product.dateAdded.toISOString()).toBe('2025-11-26T17:03:38.000Z');
      expect(product.updatedDate.toISOString()).toBe(
        '2025-11-30T17:03:38.000Z',
      );
    });

    it('un UPC con cero inicial se guarda como número y se recupera rellenando a 12 dígitos', async () => {
      const rows = await db.dataSource.query<{ upc_code: string }[]>(
        `select upc_code::text from products where upc_code < 100000000000`,
      );
      expect(rows.length).toBeGreaterThan(0);
      for (const { upc_code } of rows) {
        expect(upc_code.padStart(12, '0')).toHaveLength(12);
      }
    });

    it('crea los usuarios admin y manager con la contraseña legible', async () => {
      const users = await db.dataSource
        .getRepository(User)
        .find({ order: { username: 'ASC' } });
      expect(users.map((u) => [u.username, u.password, u.role])).toEqual([
        ['admin@prueba.local', 'Admin123!', Role.ADMIN],
        ['manager@prueba.local', 'Manager123!', Role.MANAGER],
      ]);
    });
  });

  describe('segunda carga (idempotencia por clave única)', () => {
    it('no crea nada y todo figura como ya existente', () => {
      expect(second.categories).toEqual({ created: 0, existing: 5 });
      expect(second.subcategories).toEqual({ created: 0, existing: 17 });
      expect(second.products).toEqual({ created: 0, existing: 111 });
      expect(second.rejects).toEqual({ created: 0, existing: 9 });
      expect(second.users).toEqual({ created: 0, existing: 2 });
    });

    it('la base mantiene exactamente las mismas cantidades', async () => {
      expect(await countAll(db)).toEqual(afterFirst);
    });

    it('sigue informando las normalizaciones y los rechazos', () => {
      expect(second.normalized).toHaveLength(4);
      expect(second.rejected).toHaveLength(9);
    });

    it('ignora un producto existente aunque se haya editado: no pisa los cambios', async () => {
      const products = db.dataSource.getRepository(Product);
      await products.update(
        { upcCode: '795106933306' },
        { upcDescription: 'Editado desde la API', modifiedBy: 'admin' },
      );

      const third = await service.load(csv);

      expect(third.products).toEqual({ created: 0, existing: 111 });
      const stored = await products.findOneByOrFail({
        upcCode: '795106933306',
      });
      expect(stored.upcDescription).toBe('Editado desde la API');
      expect(stored.modifiedBy).toBe('admin');
    });

    it('ignora un usuario existente aunque se le haya cambiado la contraseña', async () => {
      await db.dataSource
        .getRepository(User)
        .update({ username: 'admin@prueba.local' }, { password: 'Nueva456!' });

      await service.load(csv);

      const admin = await db.dataSource
        .getRepository(User)
        .findOneByOrFail({ username: 'admin@prueba.local' });
      expect(admin.password).toBe('Nueva456!');
    });
  });
});

describe('LoadService: atomicidad (PostgreSQL real)', () => {
  it('si falla un paso, no queda ningún dato parcial', async () => {
    const db = await createTestDatabase();
    try {
      const service = new LoadService(db.dataSource);
      const invalidUser = {
        username: 'roto@prueba.local',
        password: 'x',
        role: 'superuser',
      } as unknown as SeedUser;

      await expect(
        service.load(csv, { users: [invalidUser] }),
      ).rejects.toThrow();

      expect(await countAll(db)).toEqual({
        categories: 0,
        subcategories: 0,
        products: 0,
        rejects: 0,
        users: 0,
      });
    } finally {
      await db.drop();
    }
  });
});

/** UpcCode de una línea del CSV (la línea 1 es el encabezado). */
function upcOfLine(line: number): string {
  const text = csv.split(/\r?\n/)[line - 1];
  return text.split(',')[2].trim();
}
