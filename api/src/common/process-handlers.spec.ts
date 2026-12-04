import { EventEmitter } from 'events';
import { ProcessLike, registerProcessHandlers } from './process-handlers';

class FakeProcess extends EventEmitter implements ProcessLike {
  exitCode: number | undefined;

  exit(code: number): void {
    this.exitCode = code;
  }
}

describe('registerProcessHandlers', () => {
  let proc: FakeProcess;
  let logger: { error: jest.Mock<void, [string]> };

  beforeEach(() => {
    proc = new FakeProcess();
    logger = { error: jest.fn<void, [string]>() };
    registerProcessHandlers(proc, logger);
  });

  it('registra el error y termina el proceso con código 1 ante un uncaughtException', () => {
    proc.emit('uncaughtException', new Error('explotó'));

    expect(logger.error).toHaveBeenCalledTimes(1);
    expect(logger.error.mock.calls[0][0]).toContain('explotó');
    expect(proc.exitCode).toBe(1);
  });

  it('registra el motivo y termina el proceso con código 1 ante un unhandledRejection', () => {
    proc.emit('unhandledRejection', new Error('promesa rechazada'));

    expect(logger.error).toHaveBeenCalledTimes(1);
    expect(logger.error.mock.calls[0][0]).toContain('promesa rechazada');
    expect(proc.exitCode).toBe(1);
  });

  it('tolera un motivo que no es un Error', () => {
    proc.emit('unhandledRejection', 'cadena suelta');

    expect(logger.error.mock.calls[0][0]).toContain('cadena suelta');
    expect(proc.exitCode).toBe(1);
  });
});
