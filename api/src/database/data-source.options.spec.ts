import { buildDataSourceOptions } from './data-source.options';

const env = { DATABASE_URL: 'postgresql://prueba:prueba123@localhost:5432/db' };

describe('buildDataSourceOptions', () => {
  it('usa PostgreSQL con la URL de conexión recibida', () => {
    const options = buildDataSourceOptions(env);
    expect(options.type).toBe('postgres');
    expect(options.url).toBe(env.DATABASE_URL);
  });

  it('nunca sincroniza el esquema automáticamente', () => {
    expect(buildDataSourceOptions(env).synchronize).toBe(false);
  });

  it('no ejecuta migraciones por sí sola: se corren con el comando', () => {
    expect(buildDataSourceOptions(env).migrationsRun).toBe(false);
  });

  it('busca las entidades y las migraciones dentro de database/', () => {
    const { entities, migrations } = buildDataSourceOptions(env);
    expect(entities).toEqual([expect.stringMatching(/database\/entities\/\*/)]);
    expect(migrations).toEqual([
      expect.stringMatching(/database\/migrations\/\*/),
    ]);
  });
});
