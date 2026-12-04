import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../config/env';
import { LoadSummary } from './interfaces/load-summary.interface';
import { LoadService } from './load.service';

/** Lee el CSV configurado en `CSV_PATH` y ejecuta la carga inicial. */
@Injectable()
export class InitialLoadService {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly loadService: LoadService,
  ) {}

  async run(): Promise<LoadSummary> {
    const csvPath = resolve(this.config.get('CSV_PATH', { infer: true }));
    return this.loadService.load(await this.readCsv(csvPath));
  }

  private async readCsv(csvPath: string): Promise<string> {
    try {
      return await readFile(csvPath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`No se encontró el CSV en ${csvPath}`);
      }
      throw error;
    }
  }
}
