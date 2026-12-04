import { config } from 'dotenv';
import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../data-source.options';

config({ path: ['../.env', '.env'], quiet: true });

export interface TestDatabase {
  /** URL de conexión de la base temporal. */
  url: string;
  dataSource: DataSource;
  drop(): Promise<void>;
}

function withDatabase(url: string, database: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

async function runAdminQuery(baseUrl: string, sql: string): Promise<void> {
  const admin = new Client({
    connectionString: withDatabase(baseUrl, 'postgres'),
  });
  await admin.connect();
  try {
    await admin.query(sql);
  } finally {
    await admin.end();
  }
}

/**
 * Crea una base temporal vacía en el mismo servidor, aplica las migraciones y
 * la deja lista para las pruebas. `drop()` la elimina sin tocar `productos_upc`.
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const baseUrl = process.env.DATABASE_URL;
  if (!baseUrl) {
    throw new Error('DATABASE_URL no está definida');
  }

  const name = `productos_upc_test_${process.pid}_${Date.now()}`;
  await runAdminQuery(baseUrl, `CREATE DATABASE "${name}"`);

  const url = withDatabase(baseUrl, name);
  const dataSource = new DataSource(
    buildDataSourceOptions({ DATABASE_URL: url }),
  );
  await dataSource.initialize();
  await dataSource.runMigrations();

  return {
    url,
    dataSource,
    drop: async (): Promise<void> => {
      await dataSource.destroy();
      await runAdminQuery(
        baseUrl,
        `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`,
      );
    },
  };
}
