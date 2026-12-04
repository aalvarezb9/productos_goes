import { validateEnv } from './env';

const required = {
  DATABASE_URL: 'postgresql://prueba:prueba123@localhost:5432/productos_upc',
  JWT_SECRET: 'secreto',
};

describe('validateEnv', () => {
  it('aplica valores por defecto cuando solo vienen las variables obligatorias', () => {
    expect(validateEnv(required)).toEqual({
      ...required,
      API_PORT: 3000,
      CSV_PATH: '../data/productos.csv',
    });
  });

  it('convierte API_PORT a número', () => {
    expect(validateEnv({ ...required, API_PORT: '4000' }).API_PORT).toBe(4000);
  });

  it('falla si falta DATABASE_URL', () => {
    expect(() => validateEnv({ JWT_SECRET: 'secreto' })).toThrow(
      'DATABASE_URL',
    );
  });

  it('falla si falta JWT_SECRET', () => {
    expect(() => validateEnv({ DATABASE_URL: required.DATABASE_URL })).toThrow(
      'JWT_SECRET',
    );
  });

  it('falla si API_PORT no es un puerto válido', () => {
    expect(() => validateEnv({ ...required, API_PORT: 'abc' })).toThrow(
      'API_PORT',
    );
  });
});
