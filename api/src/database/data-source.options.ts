import { sep } from 'path';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Env } from '../config/env';

/** Los patrones de archivos usan `/` también en Windows. */
const baseDir = __dirname.split(sep).join('/');

/**
 * Opciones de conexión compartidas por la aplicación y por el CLI de TypeORM.
 * El esquema solo cambia mediante migraciones: `synchronize` y `migrationsRun`
 * son siempre `false`.
 */
export function buildDataSourceOptions(
  env: Pick<Env, 'DATABASE_URL'>,
): PostgresConnectionOptions {
  return {
    type: 'postgres',
    url: env.DATABASE_URL,
    entities: [`${baseDir}/entities/*.entity.{ts,js}`],
    migrations: [`${baseDir}/migrations/*.{ts,js}`],
    synchronize: false,
    migrationsRun: false,
  };
}
