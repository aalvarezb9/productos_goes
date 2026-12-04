import { getNotifications } from '@/notifications/notification-store';
import {
  jsonResponse,
  mockFetch,
  respondWith,
  respondWithJson,
  sentRequest,
  textResponse,
  type FetchMock,
} from '@/testing/mock-fetch';
import { configureClient, request } from './client';
import { ApiError } from './errors';
import { getPendingCount } from './request-tracker';

const NETWORK_MESSAGE = 'No se pudo conectar con el servidor';

describe('cliente HTTP', () => {
  let fetchMock: FetchMock;

  beforeEach(() => {
    fetchMock = mockFetch();
    respondWithJson(fetchMock, 200, { status: 200, data: { ok: true } });
  });

  describe('cabeceras y dirección', () => {
    it('envía el secreto en X-Jwt-Secret en una lectura', async () => {
      await request('/products');

      expect(sentRequest(fetchMock).headers.get('X-Jwt-Secret')).toBe(
        'test-secret',
      );
    });

    it('envía el secreto también en el login, que no lleva token', async () => {
      await request('/auth/login', { auth: false });

      expect(sentRequest(fetchMock).headers.get('X-Jwt-Secret')).toBe(
        'test-secret',
      );
    });

    it('envía el secreto en una escritura', async () => {
      await request('/products', { method: 'POST', body: { upcCode: '1' } });

      expect(sentRequest(fetchMock).headers.get('X-Jwt-Secret')).toBe(
        'test-secret',
      );
    });

    it('pide JSON', async () => {
      await request('/products');

      expect(sentRequest(fetchMock).headers.get('Accept')).toBe(
        'application/json',
      );
    });

    it('la dirección sale de NEXT_PUBLIC_API_URL', async () => {
      await request('/products/7');

      expect(sentRequest(fetchMock).url).toBe('http://api.test/products/7');
    });

    it('sin NEXT_PUBLIC_API_URL usa la API local del puerto 3000', async () => {
      const previous = process.env.NEXT_PUBLIC_API_URL;
      delete process.env.NEXT_PUBLIC_API_URL;
      try {
        await request('/products');

        expect(sentRequest(fetchMock).url).toBe(
          'http://localhost:3000/products',
        );
      } finally {
        process.env.NEXT_PUBLIC_API_URL = previous;
      }
    });

    it('codifica los parámetros de la consulta', async () => {
      await request('/auth/login', {
        auth: false,
        query: { username: 'admin@prueba.local', password: 'Admin 123!&x=y' },
      });

      const url = new URL(sentRequest(fetchMock).url);
      expect(url.pathname).toBe('/auth/login');
      expect(url.searchParams.get('username')).toBe('admin@prueba.local');
      expect(url.searchParams.get('password')).toBe('Admin 123!&x=y');
      expect([...url.searchParams.keys()]).toEqual(['username', 'password']);
    });

    it('sin consulta no añade un signo de interrogación', async () => {
      await request('/products');

      expect(sentRequest(fetchMock).url).not.toContain('?');
    });
  });

  describe('lecturas (GET): el token va en Authorization', () => {
    beforeEach(() => {
      configureClient({ getToken: () => 'jwt-abc' });
    });

    it('usa GET por defecto y envía Authorization: Bearer', async () => {
      await request('/products');

      const sent = sentRequest(fetchMock);
      expect(sent.method).toBe('GET');
      expect(sent.headers.get('Authorization')).toBe('Bearer jwt-abc');
    });

    it('no envía cuerpo ni Content-Type', async () => {
      await request('/products');

      const sent = sentRequest(fetchMock);
      expect(sent.body).toBeUndefined();
      expect(sent.headers.has('Content-Type')).toBe(false);
    });

    it('el borrado (GET) lleva el token en Authorization, sin cuerpo', async () => {
      await request('/products/7/delete');

      const sent = sentRequest(fetchMock);
      expect(sent.method).toBe('GET');
      expect(sent.headers.get('Authorization')).toBe('Bearer jwt-abc');
      expect(sent.body).toBeUndefined();
    });

    it('sin sesión no envía Authorization', async () => {
      configureClient({ getToken: () => null });

      await request('/products');

      expect(sentRequest(fetchMock).headers.has('Authorization')).toBe(false);
    });

    it('el login nunca envía el token, aunque haya una sesión', async () => {
      await request('/auth/login', { auth: false });

      expect(sentRequest(fetchMock).headers.has('Authorization')).toBe(false);
    });
  });

  describe('escrituras (POST, PUT, PATCH): el token va en el cuerpo', () => {
    beforeEach(() => {
      configureClient({ getToken: () => 'jwt-abc' });
    });

    it.each(['POST', 'PUT', 'PATCH'] as const)(
      '%s envía el token en el campo token junto al resto de campos',
      async (method) => {
        await request('/products', {
          method,
          body: { upcCode: '123456789012', categoryCode: 'BEB' },
        });

        const sent = sentRequest(fetchMock);
        expect(sent.method).toBe(method);
        expect(sent.body).toEqual({
          upcCode: '123456789012',
          categoryCode: 'BEB',
          token: 'jwt-abc',
        });
      },
    );

    it('no usa Authorization y declara el cuerpo como JSON', async () => {
      await request('/products', { method: 'POST', body: { upcCode: '1' } });

      const sent = sentRequest(fetchMock);
      expect(sent.headers.has('Authorization')).toBe(false);
      expect(sent.headers.get('Content-Type')).toBe('application/json');
    });

    it('el token de la sesión manda sobre uno que venga en el cuerpo', async () => {
      await request('/products', {
        method: 'POST',
        body: { upcCode: '1', token: 'otro' },
      });

      expect((sentRequest(fetchMock).body as { token: string }).token).toBe(
        'jwt-abc',
      );
    });

    it('sin sesión no inventa un token', async () => {
      configureClient({ getToken: () => null });

      await request('/products', { method: 'POST', body: { upcCode: '1' } });

      expect(sentRequest(fetchMock).body).toEqual({ upcCode: '1' });
    });

    it('una escritura sin cuerpo envía solo el token', async () => {
      await request('/products', { method: 'POST' });

      expect(sentRequest(fetchMock).body).toEqual({ token: 'jwt-abc' });
    });

    it('no modifica el objeto que recibe', async () => {
      const body = { upcCode: '1' };

      await request('/products', { method: 'POST', body });

      expect(body).toEqual({ upcCode: '1' });
    });
  });

  describe('respuestas correctas', () => {
    it('devuelve el contenido de data cuando viene en la envoltura', async () => {
      respondWithJson(fetchMock, 200, {
        status: 200,
        data: { id: 7, upcCode: '000000000007' },
      });

      await expect(request('/products/7')).resolves.toEqual({
        id: 7,
        upcCode: '000000000007',
      });
    });

    it('devuelve un arreglo tal cual cuando data es una colección', async () => {
      respondWithJson(fetchMock, 200, {
        status: 200,
        data: [{ id: 1 }, { id: 2 }],
      });

      await expect(request('/products')).resolves.toEqual([
        { id: 1 },
        { id: 2 },
      ]);
    });

    it('un arreglo vacío es un resultado válido', async () => {
      respondWithJson(fetchMock, 200, { status: 200, data: [] });

      await expect(request('/products')).resolves.toEqual([]);
    });

    it('acepta el cuerpo directo del login, que no lleva envoltura', async () => {
      respondWithJson(fetchMock, 200, { accessToken: 'jwt-abc' });

      await expect(request('/auth/login', { auth: false })).resolves.toEqual({
        accessToken: 'jwt-abc',
      });
    });

    it('un cuerpo con un campo status pero sin data no se confunde con la envoltura', async () => {
      respondWithJson(fetchMock, 200, { status: 'activo', nombre: 'x' });

      await expect(request('/algo')).resolves.toEqual({
        status: 'activo',
        nombre: 'x',
      });
    });

    it('no muestra ningún toast', async () => {
      await request('/products');

      expect(getNotifications()).toEqual([]);
    });
  });

  describe('errores de la API', () => {
    it('lanza ApiError con el estado y el mensaje de la envoltura de error', async () => {
      respondWithJson(fetchMock, 404, {
        status: 404,
        data: null,
        message: 'El producto 9 no existe',
      });

      const failure = await request('/products/9').catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(ApiError);
      expect(failure).toMatchObject({
        status: 404,
        message: 'El producto 9 no existe',
      });
    });

    it.each([400, 401, 403, 404, 409, 500])(
      'un %i muestra un toast de error con el mensaje de la API, sin que la pantalla lo pida',
      async (status) => {
        respondWithJson(fetchMock, status, {
          status,
          data: null,
          message: `mensaje ${status}`,
        });

        await request('/products').catch(() => undefined);

        expect(getNotifications()).toEqual([
          expect.objectContaining({
            kind: 'error',
            message: `mensaje ${status}`,
          }),
        ]);
      },
    );

    it('el detalle técnico viaja en el ApiError y en el toast', async () => {
      respondWithJson(fetchMock, 500, {
        status: 500,
        data: null,
        message: 'fallo inesperado',
        detail: 'Error: fallo inesperado\n    at Servicio.crear',
      });

      const failure = await request('/products').catch((e: unknown) => e);

      expect((failure as ApiError).detail).toContain('Servicio.crear');
      expect(getNotifications()[0]).toMatchObject({
        message: 'fallo inesperado',
        detail: 'Error: fallo inesperado\n    at Servicio.crear',
      });
    });

    it('el mensaje de validación (400) se muestra completo', async () => {
      respondWithJson(fetchMock, 400, {
        status: 400,
        data: null,
        message: 'upcCode es obligatorio; categoryCode es obligatorio',
      });

      await request('/products', { method: 'POST' }).catch(() => undefined);

      expect(getNotifications()[0].message).toBe(
        'upcCode es obligatorio; categoryCode es obligatorio',
      );
    });

    it('un error sin envoltura (por ejemplo, un 502 de un proxy) muestra un mensaje claro', async () => {
      respondWith(fetchMock, () =>
        textResponse(502, '<html>Bad Gateway</html>'),
      );

      const failure = await request('/products').catch((e: unknown) => e);

      expect(failure).toMatchObject({
        status: 502,
        message: 'La solicitud falló (HTTP 502)',
      });
      expect(getNotifications()[0].message).toBe(
        'La solicitud falló (HTTP 502)',
      );
    });

    it('un error con cuerpo vacío también muestra un mensaje claro', async () => {
      respondWith(fetchMock, () => textResponse(500, ''));

      await request('/products').catch(() => undefined);

      expect(getNotifications()[0].message).toBe(
        'La solicitud falló (HTTP 500)',
      );
    });

    it('una respuesta correcta que no es JSON se trata como un error', async () => {
      respondWith(fetchMock, () => textResponse(200, 'esto no es JSON'));

      const failure = await request('/products').catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(ApiError);
      expect(getNotifications()[0].message).toBe(
        'La respuesta del servidor no es válida',
      );
    });
  });

  describe('fallo de red', () => {
    beforeEach(() => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    });

    it('lanza ApiError con estado 0', async () => {
      const failure = await request('/products').catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(ApiError);
      expect(failure).toMatchObject({ status: 0, message: NETWORK_MESSAGE });
    });

    it('muestra el toast "No se pudo conectar con el servidor"', async () => {
      await request('/products').catch(() => undefined);

      expect(getNotifications()).toEqual([
        expect.objectContaining({ kind: 'error', message: NETWORK_MESSAGE }),
      ]);
    });

    it('no avisa a la sesión: sin conexión no significa sesión caducada', async () => {
      const onUnauthorized = jest.fn();
      configureClient({ onUnauthorized });

      await request('/products').catch(() => undefined);

      expect(onUnauthorized).not.toHaveBeenCalled();
    });
  });

  describe('sesión rechazada (401)', () => {
    const reject401 = (): void =>
      respondWithJson(fetchMock, 401, {
        status: 401,
        data: null,
        message: 'Token inválido',
      });

    it('avisa a la sesión una sola vez para que se descarte', async () => {
      const onUnauthorized = jest.fn();
      configureClient({ onUnauthorized });
      reject401();

      await request('/products').catch(() => undefined);

      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    it('antes muestra el mensaje en un toast', async () => {
      let toastsWhenNotified = -1;
      configureClient({
        onUnauthorized: () => {
          toastsWhenNotified = getNotifications().length;
        },
      });
      reject401();

      await request('/products').catch(() => undefined);

      expect(toastsWhenNotified).toBe(1);
    });

    it('el 401 del login ("Contraseña incorrecta") no toca la sesión', async () => {
      const onUnauthorized = jest.fn();
      configureClient({ onUnauthorized });
      respondWithJson(fetchMock, 401, {
        status: 401,
        data: null,
        message: 'Contraseña incorrecta',
      });

      await request('/auth/login', { auth: false }).catch(() => undefined);

      expect(onUnauthorized).not.toHaveBeenCalled();
      expect(getNotifications()[0].message).toBe('Contraseña incorrecta');
    });

    it.each([400, 403, 404, 409, 500])(
      'un %i no descarta la sesión',
      async (status) => {
        const onUnauthorized = jest.fn();
        configureClient({ onUnauthorized });
        respondWithJson(fetchMock, status, {
          status,
          data: null,
          message: 'x',
        });

        await request('/products').catch(() => undefined);

        expect(onUnauthorized).not.toHaveBeenCalled();
      },
    );

    it('sin ningún gestor registrado, el error se lanza igual', async () => {
      reject401();

      await expect(request('/products')).rejects.toBeInstanceOf(ApiError);
    });
  });

  describe('indicador de carga', () => {
    it('cuenta la petición mientras espera y la libera al terminar', async () => {
      let release!: (response: Response) => void;
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            release = resolve;
          }),
      );

      const pending = request('/products');
      expect(getPendingCount()).toBe(1);

      release(jsonResponse(200, { status: 200, data: [] }));
      await pending;
      expect(getPendingCount()).toBe(0);
    });

    it('ya está contada cuando se llama a fetch', async () => {
      let countedInFetch = -1;
      fetchMock.mockImplementation(() => {
        countedInFetch = getPendingCount();
        return Promise.resolve(jsonResponse(200, { status: 200, data: [] }));
      });

      await request('/products');

      expect(countedInFetch).toBe(1);
    });

    it('la libera ante un error de la API', async () => {
      respondWithJson(fetchMock, 500, {
        status: 500,
        data: null,
        message: 'x',
      });

      await request('/products').catch(() => undefined);

      expect(getPendingCount()).toBe(0);
    });

    it('la libera ante un fallo de red', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      await request('/products').catch(() => undefined);

      expect(getPendingCount()).toBe(0);
    });

    it('la libera aunque la respuesta no sea JSON', async () => {
      respondWith(fetchMock, () => textResponse(200, 'no es JSON'));

      await request('/products').catch(() => undefined);

      expect(getPendingCount()).toBe(0);
    });

    it('con dos peticiones a la vez, sigue contando hasta que termina la última', async () => {
      const releases: Array<(response: Response) => void> = [];
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            releases.push(resolve);
          }),
      );

      const first = request('/products');
      const second = request('/categories');
      expect(getPendingCount()).toBe(2);

      releases[0](jsonResponse(200, { status: 200, data: [] }));
      await first;
      expect(getPendingCount()).toBe(1);

      releases[1](jsonResponse(200, { status: 200, data: [] }));
      await second;
      expect(getPendingCount()).toBe(0);
    });
  });

  describe('configuración incorrecta', () => {
    it('sin NEXT_PUBLIC_JWT_SECRET falla con un mensaje claro y no llama a la API', async () => {
      const previous = process.env.NEXT_PUBLIC_JWT_SECRET;
      delete process.env.NEXT_PUBLIC_JWT_SECRET;
      try {
        await expect(request('/products')).rejects.toThrow(
          'NEXT_PUBLIC_JWT_SECRET no está configurada',
        );

        expect(fetchMock).not.toHaveBeenCalled();
        expect(getPendingCount()).toBe(0);
      } finally {
        process.env.NEXT_PUBLIC_JWT_SECRET = previous;
      }
    });
  });
});
