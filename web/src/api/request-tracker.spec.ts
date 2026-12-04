import {
  getPendingCount,
  resetRequestTracker,
  subscribe,
  track,
} from './request-tracker';

/** Una promesa que la prueba resuelve o rechaza cuando quiere. */
function deferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: Error) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('request-tracker', () => {
  it('empieza sin peticiones en curso', () => {
    expect(getPendingCount()).toBe(0);
  });

  describe('track', () => {
    it('cuenta la petición mientras está pendiente y deja de contarla al terminar', async () => {
      const request = deferred<string>();

      const tracked = track(() => request.promise);

      expect(getPendingCount()).toBe(1);
      request.resolve('listo');
      await tracked;
      expect(getPendingCount()).toBe(0);
    });

    it('devuelve lo que devuelve la operación', async () => {
      await expect(track(() => Promise.resolve({ id: 7 }))).resolves.toEqual({
        id: 7,
      });
    });

    it('ya está contada cuando la operación empieza a ejecutarse', async () => {
      let countedInside = -1;

      await track(() => {
        countedInside = getPendingCount();
        return Promise.resolve();
      });

      expect(countedInside).toBe(1);
    });

    it('si la operación falla, deja de contarla y relanza el mismo error', async () => {
      const failure = new Error('fallo de red');

      await expect(track(() => Promise.reject(failure))).rejects.toBe(failure);

      expect(getPendingCount()).toBe(0);
    });

    it('si la operación lanza antes de devolver la promesa, también deja de contarla', async () => {
      const failure = new Error('lanzó de forma síncrona');

      await expect(
        track(() => {
          throw failure;
        }),
      ).rejects.toBe(failure);

      expect(getPendingCount()).toBe(0);
    });

    it('con peticiones simultáneas se mantiene hasta que termina la última', async () => {
      const first = deferred<void>();
      const second = deferred<void>();

      const trackedFirst = track(() => first.promise);
      const trackedSecond = track(() => second.promise);
      expect(getPendingCount()).toBe(2);

      first.resolve();
      await trackedFirst;
      expect(getPendingCount()).toBe(1);

      second.resolve();
      await trackedSecond;
      expect(getPendingCount()).toBe(0);
    });

    it('una petición que termina con error no apaga las que siguen en curso', async () => {
      const slow = deferred<void>();
      const failing = deferred<void>();

      const trackedSlow = track(() => slow.promise);
      const trackedFailing = track(() => failing.promise);
      failing.reject(new Error('500'));
      await expect(trackedFailing).rejects.toThrow('500');

      expect(getPendingCount()).toBe(1);
      slow.resolve();
      await trackedSlow;
      expect(getPendingCount()).toBe(0);
    });

    it('nunca baja de cero, aunque se reinicie con una petición todavía pendiente', async () => {
      const request = deferred<void>();
      const tracked = track(() => request.promise);

      resetRequestTracker();
      request.resolve();
      await tracked;

      expect(getPendingCount()).toBe(0);
    });
  });

  describe('subscribe', () => {
    it('avisa cada vez que cambia el número de peticiones', async () => {
      const listener = jest.fn();
      subscribe(listener);
      const request = deferred<void>();

      const tracked = track(() => request.promise);
      expect(listener).toHaveBeenCalledTimes(1);

      request.resolve();
      await tracked;
      expect(listener).toHaveBeenCalledTimes(2);
    });

    it('deja de avisar a quien se desuscribe', async () => {
      const listener = jest.fn();
      const unsubscribe = subscribe(listener);
      unsubscribe();

      await track(() => Promise.resolve());

      expect(listener).not.toHaveBeenCalled();
    });

    it('avisa a todos los suscriptores', async () => {
      const first = jest.fn();
      const second = jest.fn();
      subscribe(first);
      subscribe(second);

      await track(() => Promise.resolve());

      expect(first).toHaveBeenCalledTimes(2);
      expect(second).toHaveBeenCalledTimes(2);
    });
  });
});
