import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { Env } from '../config/env';
import { LoadSummary } from './interfaces/load-summary.interface';
import { InitialLoadService } from './initial-load.service';
import { LoadService } from './load.service';

const summary = { totalRows: 1 } as LoadSummary;

function configWith(csvPath: string): ConfigService<Env, true> {
  return {
    get: (key: keyof Env): string => {
      if (key !== 'CSV_PATH') {
        throw new Error(`Clave inesperada: ${key}`);
      }
      return csvPath;
    },
  } as unknown as ConfigService<Env, true>;
}

describe('InitialLoadService', () => {
  let dir: string;
  let load: jest.Mock<Promise<LoadSummary>, [string]>;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'carga-'));
    load = jest.fn<Promise<LoadSummary>, [string]>().mockResolvedValue(summary);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function serviceFor(csvPath: string): InitialLoadService {
    return new InitialLoadService(configWith(csvPath), {
      load,
    } as unknown as LoadService);
  }

  it('lee el CSV de CSV_PATH y se lo entrega al servicio de carga', async () => {
    const csvPath = join(dir, 'productos.csv');
    writeFileSync(csvPath, 'Id,UpcDescription\n1,Leche\n', 'utf8');

    const result = await serviceFor(csvPath).run();

    expect(load).toHaveBeenCalledWith('Id,UpcDescription\n1,Leche\n');
    expect(result).toBe(summary);
  });

  it('conserva los acentos del archivo UTF-8', async () => {
    const csvPath = join(dir, 'productos.csv');
    writeFileSync(csvPath, 'Bebida Energizante Sin Azúcar', 'utf8');

    await serviceFor(csvPath).run();

    expect(load).toHaveBeenCalledWith('Bebida Energizante Sin Azúcar');
  });

  it('si el archivo no existe, falla con un mensaje que incluye la ruta', async () => {
    const missing = join(dir, 'no-existe.csv');

    await expect(serviceFor(missing).run()).rejects.toThrow(
      `No se encontró el CSV en ${missing}`,
    );
    expect(load).not.toHaveBeenCalled();
  });
});
