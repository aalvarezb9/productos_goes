import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { formatSummary } from '../load/format-summary';
import { InitialLoadService } from '../load/initial-load.service';

const SUCCESS = 0;
const FAILURE = 1;

/** Comando `pnpm load`: ejecuta la carga inicial e imprime el resumen. */
async function main(): Promise<number> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const summary = await app.get(InitialLoadService).run();
    console.log(formatSummary(summary));
    return SUCCESS;
  } catch (error) {
    console.error(
      `La carga falló y no se guardó nada: ${
        error instanceof Error ? error.message : 'Error desconocido'
      }`,
    );
    return FAILURE;
  } finally {
    await app.close();
  }
}

void main().then((code) => process.exit(code));
