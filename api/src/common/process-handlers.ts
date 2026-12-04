import { LoggerService } from '@nestjs/common';

export interface ProcessLike {
  on(
    event: 'uncaughtException' | 'unhandledRejection',
    listener: (reason: unknown) => void,
  ): unknown;
  exit(code: number): void;
}

const FAILURE_EXIT_CODE = 1;

/**
 * Deja el error en el log y termina el proceso con código 1: un error que
 * nadie capturó deja la aplicación en un estado dudoso, y Docker
 * (`restart: unless-stopped`) la levanta de nuevo limpia.
 */
export function registerProcessHandlers(
  proc: ProcessLike,
  logger: Pick<LoggerService, 'error'>,
): void {
  const fail = (origin: string, reason: unknown): void => {
    const detail =
      reason instanceof Error
        ? (reason.stack ?? reason.message)
        : String(reason);
    logger.error(`${origin}: ${detail}`);
    proc.exit(FAILURE_EXIT_CODE);
  };

  proc.on('uncaughtException', (reason) => fail('uncaughtException', reason));
  proc.on('unhandledRejection', (reason) => fail('unhandledRejection', reason));
}
