import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env';
import { buildDataSourceOptions } from './data-source.options';

// Usado por el CLI de TypeORM (migration:generate, migration:run, migration:revert).
config({ path: ['../.env', '.env'] });

export default new DataSource(buildDataSourceOptions(validateEnv(process.env)));
