export interface Env {
  DATABASE_URL: string;
  JWT_SECRET: string;
  API_PORT: number;
  CSV_PATH: string;
}

const DEFAULT_API_PORT = 3000;
const DEFAULT_CSV_PATH = '../data/productos.csv';
const MAX_PORT = 65535;

function readRequired(raw: Record<string, unknown>, key: keyof Env): string {
  const value = raw[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Falta la variable de entorno ${key}`);
  }
  return value;
}

function readPort(raw: Record<string, unknown>): number {
  const value = raw.API_PORT;
  if (value === undefined || value === '') {
    return DEFAULT_API_PORT;
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`API_PORT debe ser un puerto válido (1-${MAX_PORT})`);
  }
  return port;
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const csvPath = raw.CSV_PATH;
  return {
    DATABASE_URL: readRequired(raw, 'DATABASE_URL'),
    JWT_SECRET: readRequired(raw, 'JWT_SECRET'),
    API_PORT: readPort(raw),
    CSV_PATH:
      typeof csvPath === 'string' && csvPath !== ''
        ? csvPath
        : DEFAULT_CSV_PATH,
  };
}
