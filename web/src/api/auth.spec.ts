import { getNotifications } from '@/notifications/notification-store';
import { configureClient } from './client';
import { ApiError } from './errors';
import { getPendingCount } from './request-tracker';
import {
  jsonResponse,
  mockFetch,
  respondWithJson,
  sentRequest,
  type FetchMock,
} from '@/testing/mock-fetch';
import { login } from './auth';

describe('login (api/auth)', () => {
  let fetchMock: FetchMock;

  beforeEach(() => {
    fetchMock = mockFetch();
    respondWithJson(fetchMock, 200, { accessToken: 'jwt-abc' });
  });

  it('llama a GET /auth/login con el usuario y la contraseña en la URL', async () => {
    await login({ username: 'admin@prueba.local', password: 'Admin123!' });

    const sent = sentRequest(fetchMock);
    const url = new URL(sent.url);
    expect(sent.method).toBe('GET');
    expect(url.pathname).toBe('/auth/login');
    expect(url.searchParams.get('username')).toBe('admin@prueba.local');
    expect(url.searchParams.get('password')).toBe('Admin123!');
  });

  it('envía X-Jwt-Secret, como todas las peticiones', async () => {
    await login({ username: 'a', password: 'b' });

    expect(sentRequest(fetchMock).headers.get('X-Jwt-Secret')).toBe(
      'test-secret',
    );
  });

  it('nunca envía el token de una sesión anterior', async () => {
    configureClient({ getToken: () => 'token-viejo' });

    await login({ username: 'a', password: 'b' });

    expect(sentRequest(fetchMock).headers.has('Authorization')).toBe(false);
  });

  it('codifica los caracteres especiales de la contraseña', async () => {
    await login({ username: 'a b', password: 'p&q=r#s%t+u' });

    const url = new URL(sentRequest(fetchMock).url);
    expect(url.searchParams.get('username')).toBe('a b');
    expect(url.searchParams.get('password')).toBe('p&q=r#s%t+u');
    expect([...url.searchParams.keys()]).toEqual(['username', 'password']);
  });

  it('devuelve el accessToken que responde la API (sin envoltura)', async () => {
    await expect(login({ username: 'a', password: 'b' })).resolves.toEqual({
      accessToken: 'jwt-abc',
    });
  });

  it('cuenta la petición para el indicador de carga mientras espera', async () => {
    let release!: (response: Response) => void;
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          release = resolve;
        }),
    );

    const pending = login({ username: 'a', password: 'b' });
    expect(getPendingCount()).toBe(1);

    release(jsonResponse(200, { accessToken: 'x' }));
    await pending;
    expect(getPendingCount()).toBe(0);
  });

  it.each(['Usuario no existe', 'Contraseña incorrecta'])(
    'el 401 "%s" lanza ApiError y se muestra en un toast',
    async (message) => {
      respondWithJson(fetchMock, 401, { status: 401, data: null, message });

      const failure = await login({ username: 'a', password: 'b' }).catch(
        (e: unknown) => e,
      );

      expect(failure).toBeInstanceOf(ApiError);
      expect(failure).toMatchObject({ status: 401, message });
      expect(getNotifications().map((n) => n.message)).toEqual([message]);
    },
  );

  it('un 401 del login no descarta ninguna sesión', async () => {
    const onUnauthorized = jest.fn();
    configureClient({ onUnauthorized });
    respondWithJson(fetchMock, 401, {
      status: 401,
      data: null,
      message: 'Contraseña incorrecta',
    });

    await login({ username: 'a', password: 'b' }).catch(() => undefined);

    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
