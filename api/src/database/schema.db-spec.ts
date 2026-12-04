import { QueryFailedError } from 'typeorm';
import { Role } from '../auth/enums/role.enum';
import { Category } from './entities/category.entity';
import { LoadReject } from './entities/load-reject.entity';
import { Product } from './entities/product.entity';
import { Subcategory } from './entities/subcategory.entity';
import { User } from './entities/user.entity';
import { createTestDatabase, TestDatabase } from './testing/test-database';

/** Códigos SQLSTATE de PostgreSQL que se esperan en las restricciones. */
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';
const CHECK_VIOLATION = '23514';
const INVALID_ENUM_VALUE = '22P02';

async function failureCode(
  operation: Promise<unknown>,
): Promise<string | undefined> {
  try {
    await operation;
    return undefined;
  } catch (error) {
    if (error instanceof QueryFailedError) {
      return (error.driverError as { code?: string }).code;
    }
    throw error;
  }
}

const audit = {
  dateAdded: new Date('2026-01-15T14:30:00Z'),
  updatedDate: new Date('2026-01-16T10:00:00Z'),
  addedBy: 'mrivera',
  modifiedBy: 'jlopez',
};

describe('esquema de la base de datos (PostgreSQL real)', () => {
  let db: TestDatabase;

  beforeAll(async () => {
    db = await createTestDatabase();
  });

  afterAll(async () => {
    await db.drop();
  });

  async function seedCategoryAndSubcategory(
    categoryCode: string,
    subcategoryCode: string,
  ): Promise<Subcategory> {
    await db.dataSource
      .getRepository(Category)
      .upsert({ code: categoryCode, name: null }, ['code']);
    const repo = db.dataSource.getRepository(Subcategory);
    const created = await repo.save(
      repo.create({ code: subcategoryCode, categoryCode }),
    );
    return created;
  }

  it('crea las cinco tablas con las migraciones', async () => {
    const rows = await db.dataSource.query<{ table_name: string }[]>(
      `select table_name from information_schema.tables
       where table_schema = 'public' and table_name <> 'migrations'
       order by table_name`,
    );
    expect(rows.map((r) => r.table_name)).toEqual([
      'categories',
      'load_rejects',
      'products',
      'subcategories',
      'users',
    ]);
  });

  describe('relaciones Categoría → SubCategoría → Producto', () => {
    it('se navegan en ambos sentidos', async () => {
      const subcategory = await seedCategoryAndSubcategory('NAV', 'NAV-UNO');
      await db.dataSource.getRepository(Product).insert({
        upcCode: '100000000001',
        upcDescription: 'Producto de navegación',
        subcategoryId: subcategory.id,
        ...audit,
      });

      const category = await db.dataSource
        .getRepository(Category)
        .findOneOrFail({
          where: { code: 'NAV' },
          relations: { subcategories: { products: true } },
        });
      expect(category.subcategories).toHaveLength(1);
      expect(category.subcategories[0].products).toHaveLength(1);

      const product = await db.dataSource.getRepository(Product).findOneOrFail({
        where: { upcCode: '100000000001' },
        relations: { subcategory: { category: true } },
      });
      expect(product.subcategory.code).toBe('NAV-UNO');
      expect(product.subcategory.category.code).toBe('NAV');
    });

    it('un producto con una subcategoría inexistente se rechaza', async () => {
      const code = await failureCode(
        db.dataSource.getRepository(Product).insert({
          upcCode: '100000000002',
          subcategoryId: 999999,
          ...audit,
        }),
      );
      expect(code).toBe(FOREIGN_KEY_VIOLATION);
    });

    it('no se puede borrar una categoría que tiene subcategorías', async () => {
      await seedCategoryAndSubcategory('FKR', 'FKR-UNO');
      const code = await failureCode(
        db.dataSource.getRepository(Category).delete({ code: 'FKR' }),
      );
      expect(code).toBe(FOREIGN_KEY_VIOLATION);
    });
  });

  describe('restricciones de productos', () => {
    it('el upcCode es único en todo el catálogo', async () => {
      const subcategory = await seedCategoryAndSubcategory('UNI', 'UNI-UNO');
      const products = db.dataSource.getRepository(Product);
      await products.insert({
        upcCode: '200000000001',
        subcategoryId: subcategory.id,
        ...audit,
      });
      const code = await failureCode(
        products.insert({
          upcCode: '200000000001',
          subcategoryId: subcategory.id,
          ...audit,
        }),
      );
      expect(code).toBe(UNIQUE_VIOLATION);
    });

    it('guarda el upcCode como número sin perder los 12 dígitos', async () => {
      const subcategory = await seedCategoryAndSubcategory('NUM', 'NUM-UNO');
      const products = db.dataSource.getRepository(Product);
      await products.insert({
        upcCode: '795106933306',
        subcategoryId: subcategory.id,
        ...audit,
      });
      const [{ data_type }] = await db.dataSource.query<
        { data_type: string }[]
      >(
        `select data_type from information_schema.columns
         where table_name = 'products' and column_name = 'upc_code'`,
      );
      expect(data_type).toBe('bigint');
      const stored = await products.findOneByOrFail({
        upcCode: '795106933306',
      });
      expect(stored.upcCode).toBe('795106933306');
    });

    it('la descripción es opcional', async () => {
      const subcategory = await seedCategoryAndSubcategory('OPC', 'OPC-UNO');
      const products = db.dataSource.getRepository(Product);
      await products.insert({
        upcCode: '300000000001',
        upcDescription: null,
        subcategoryId: subcategory.id,
        ...audit,
      });
      const stored = await products.findOneByOrFail({
        upcCode: '300000000001',
      });
      expect(stored.upcDescription).toBeNull();
    });

    it('guarda las fechas con zona horaria (UTC)', async () => {
      const subcategory = await seedCategoryAndSubcategory('FEC', 'FEC-UNO');
      const products = db.dataSource.getRepository(Product);
      await products.insert({
        upcCode: '400000000001',
        subcategoryId: subcategory.id,
        ...audit,
      });
      const stored = await products.findOneByOrFail({
        upcCode: '400000000001',
      });
      expect(stored.dateAdded.toISOString()).toBe('2026-01-15T14:30:00.000Z');
    });
  });

  describe('restricciones de subcategorías', () => {
    it('el código es único dentro de su categoría', async () => {
      await seedCategoryAndSubcategory('DUP', 'DUP-UNO');
      const repo = db.dataSource.getRepository(Subcategory);
      const code = await failureCode(
        repo.insert({ code: 'DUP-UNO', categoryCode: 'DUP' }),
      );
      expect(code).toBe(UNIQUE_VIOLATION);
    });

    it('el mismo código puede existir en otra categoría', async () => {
      await seedCategoryAndSubcategory('AAA', 'MISMO');
      const otro = await seedCategoryAndSubcategory('BBB', 'MISMO');
      expect(otro.categoryCode).toBe('BBB');
    });
  });

  describe('códigos en mayúsculas', () => {
    it('rechaza una categoría con código en minúsculas', async () => {
      const code = await failureCode(
        db.dataSource
          .getRepository(Category)
          .insert({ code: 'lac', name: null }),
      );
      expect(code).toBe(CHECK_VIOLATION);
    });

    it('rechaza una subcategoría con código en minúsculas', async () => {
      await db.dataSource
        .getRepository(Category)
        .upsert({ code: 'MAY', name: null }, ['code']);
      const code = await failureCode(
        db.dataSource
          .getRepository(Subcategory)
          .insert({ code: 'may-uno', categoryCode: 'MAY' }),
      );
      expect(code).toBe(CHECK_VIOLATION);
    });
  });

  describe('usuarios', () => {
    it('el username es único', async () => {
      const users = db.dataSource.getRepository(User);
      await users.insert({
        username: 'admin@prueba.local',
        password: 'Admin123!',
        role: Role.ADMIN,
      });
      const code = await failureCode(
        users.insert({
          username: 'admin@prueba.local',
          password: 'otra',
          role: Role.MANAGER,
        }),
      );
      expect(code).toBe(UNIQUE_VIOLATION);
    });

    it('guarda la contraseña legible, como pide el enunciado', async () => {
      const [row] = await db.dataSource.query<{ password: string }[]>(
        `select password from users where username = 'admin@prueba.local'`,
      );
      expect(row.password).toBe('Admin123!');
    });

    it('solo admite los roles admin y manager', async () => {
      const code = await failureCode(
        db.dataSource.query(
          `insert into users (username, password, role)
           values ('x@prueba.local', 'p', 'superuser')`,
        ),
      );
      expect(code).toBe(INVALID_ENUM_VALUE);
    });
  });

  describe('filas rechazadas de la carga', () => {
    it('cada número de fila se registra una sola vez', async () => {
      const rejects = db.dataSource.getRepository(LoadReject);
      await rejects.insert({
        rowNumber: 17,
        rawLine: '2,Leche Entera 1L,778100434956',
        reason: 'Duplicado exacto',
      });
      const code = await failureCode(
        rejects.insert({ rowNumber: 17, rawLine: 'otra', reason: 'otra' }),
      );
      expect(code).toBe(UNIQUE_VIOLATION);
    });
  });

  describe('índices', () => {
    it('la llave foránea de productos tiene índice', async () => {
      const rows = await db.dataSource.query<{ indexdef: string }[]>(
        `select indexdef from pg_indexes
         where tablename = 'products' and indexdef like '%subcategory_id%'`,
      );
      expect(rows.length).toBeGreaterThan(0);
    });
  });
});

describe('reversibilidad de la migración (PostgreSQL real)', () => {
  it('migration:revert elimina todo lo que creó la migración', async () => {
    const db = await createTestDatabase();
    try {
      await db.dataSource.undoLastMigration();
      const rows = await db.dataSource.query<{ table_name: string }[]>(
        `select table_name from information_schema.tables
         where table_schema = 'public' and table_name <> 'migrations'`,
      );
      expect(rows).toEqual([]);
    } finally {
      await db.drop();
    }
  });
});
