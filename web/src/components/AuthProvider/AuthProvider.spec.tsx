import { act, render } from '@testing-library/react';
import { request } from '@/api/client';
import { useAuth } from '@/hooks/useAuth';
import { getNotifications } from '@/notifications/notification-store';
import {
  jsonResponse,
  mockFetch,
  respondWithJson,
  sentRequest,
} from '@/testing/mock-fetch';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeJwt, makeSession } from '@/testing/session-fixtures';
import { AuthProvider } from './AuthProvider';
import type { AuthContextValue, SignInCredentials } from '@/auth/auth-context';
import { SESSION_STORAGE_KEY, saveSession } from '@/auth/session-storage';

let auth!: AuthContextValue;
let statuses: string[] = [];

/** Entrega a la prueba lo que ve un consumidor del contexto en cada render. */
function Capture({
  onRender,
}: {
  onRender: (value: AuthContextValue) => void;
}): null {
  onRender(useAuth());
  return null;
}

function renderProvider(): { unmount: () => void } {
  return render(
    <AuthProvider>
      <Capture
        onRender={(value) => {
          auth = value;
          statuses.push(value.status);
        }}
      />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    statuses = [];
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('al montarse', () => {
    it('sin sesión guardada queda anónimo', () => {
      renderProvider();

      expect(auth.status).toBe('anonymous');
      expect(auth.session).toBeNull();
    });

    it('con una sesión guardada la recupera, con su usuario y su rol (HU-03.4c)', () => {
      const session = makeSession('manager', 'manager@prueba.local');
      saveSession(session);

      renderProvider();

      expect(auth.status).toBe('authenticated');
      expect(auth.session).toEqual(session);
    });

    it('lo guardado y corrupto cuenta como sin sesión', () => {
      localStorage.setItem(SESSION_STORAGE_KEY, '{no es json');

      renderProvider();

      expect(auth.status).toBe('anonymous');
    });

    it('empieza en "loading" y no pasa por "anonymous" si hay sesión: no hay parpadeo del login (HU-03.9)', () => {
      saveSession(makeSession('admin'));

      renderProvider();

      expect(statuses[0]).toBe('loading');
      expect(statuses).not.toContain('anonymous');
      expect(statuses[statuses.length - 1]).toBe('authenticated');
    });

    it('sin sesión guardada también empieza en "loading" antes de decidir', () => {
      renderProvider();

      expect(statuses[0]).toBe('loading');
      expect(statuses[statuses.length - 1]).toBe('anonymous');
    });

    it('lee localStorage solo después de montar, no al renderizar (sin desajuste de hidratación)', () => {
      const getItem = jest.spyOn(Storage.prototype, 'getItem');
      let readsDuringFirstRender = -1;

      render(
        <AuthProvider>
          <Capture
            onRender={() => {
              if (readsDuringFirstRender === -1) {
                readsDuringFirstRender = getItem.mock.calls.length;
              }
            }}
          />
        </AuthProvider>,
      );

      expect(readsDuringFirstRender).toBe(0);
      expect(getItem).toHaveBeenCalled();
    });

    it('con localStorage inaccesible no se rompe y queda anónimo (HU-03.8)', () => {
      jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('denegado', 'SecurityError');
      });

      renderProvider();

      expect(auth.status).toBe('anonymous');
    });
  });

  describe('signIn', () => {
    const credentials = (role: 'admin' | 'manager'): SignInCredentials => ({
      token: makeJwt({ sub: 1, role }),
      username: `${role}@prueba.local`,
    });

    it('guarda { token, username, role }, con el rol leído del token (HU-03.4d)', () => {
      renderProvider();
      const { token, username } = credentials('manager');

      act(() => {
        auth.signIn({ token, username });
      });

      expect(auth.status).toBe('authenticated');
      expect(auth.session).toEqual({ token, username, role: 'manager' });
      expect(
        JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) as string),
      ).toEqual({
        token,
        username,
        role: 'manager',
      });
    });

    it('devuelve true y muestra el toast "Sesión iniciada"', () => {
      renderProvider();
      let ok = false;

      act(() => {
        ok = auth.signIn(credentials('admin'));
      });

      expect(ok).toBe(true);
      expect(getNotifications()).toEqual([
        expect.objectContaining({
          kind: 'success',
          message: 'Sesión iniciada',
        }),
      ]);
    });

    it('un token sin un rol válido no inicia sesión: devuelve false, avisa y no guarda nada', () => {
      renderProvider();
      let ok = true;

      act(() => {
        ok = auth.signIn({
          token: makeJwt({ sub: 1, role: 'superusuario' }),
          username: 'x',
        });
      });

      expect(ok).toBe(false);
      expect(auth.status).toBe('anonymous');
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
      expect(getNotifications()).toEqual([
        expect.objectContaining({
          kind: 'error',
          message: 'El token recibido no es válido',
        }),
      ]);
    });

    it('un token ilegible tampoco inicia sesión', () => {
      renderProvider();
      let ok = true;

      act(() => {
        ok = auth.signIn({ token: 'basura', username: 'x' });
      });

      expect(ok).toBe(false);
      expect(auth.status).toBe('anonymous');
    });

    it('si localStorage no deja guardar, la sesión sigue activa en memoria (HU-03.8)', () => {
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('cuota', 'QuotaExceededError');
      });
      renderProvider();

      act(() => {
        auth.signIn(credentials('admin'));
      });

      expect(auth.status).toBe('authenticated');
    });

    it('la sesión se recupera al volver a montar (recargar la página)', () => {
      const first = renderProvider();
      act(() => {
        auth.signIn(credentials('admin'));
      });
      first.unmount();

      renderProvider();

      expect(auth.status).toBe('authenticated');
      expect(auth.session?.role).toBe('admin');
    });
  });

  describe('signOut', () => {
    beforeEach(() => {
      saveSession(makeSession('admin'));
      renderProvider();
    });

    it('descarta la sesión de la memoria y de localStorage', () => {
      act(() => {
        auth.signOut();
      });

      expect(auth.status).toBe('anonymous');
      expect(auth.session).toBeNull();
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it('muestra el toast "Sesión cerrada" y vuelve al login', () => {
      act(() => {
        auth.signOut();
      });

      expect(getNotifications()).toEqual([
        expect.objectContaining({ kind: 'success', message: 'Sesión cerrada' }),
      ]);
      expect(routerMock.replace).toHaveBeenCalledWith('/login');
      expect(routerMock.replace).toHaveBeenCalledTimes(1);
    });
  });

  describe('integración con el cliente HTTP', () => {
    it('tras iniciar sesión, las peticiones llevan el token', async () => {
      const fetchMock = mockFetch();
      respondWithJson(fetchMock, 200, { status: 200, data: [] });
      renderProvider();
      const token = makeJwt({ sub: 1, role: 'admin' });
      act(() => {
        auth.signIn({ token, username: 'admin@prueba.local' });
      });

      await request('/products');

      expect(sentRequest(fetchMock).headers.get('Authorization')).toBe(
        `Bearer ${token}`,
      );
    });

    it('una sesión recuperada de localStorage también lo envía', async () => {
      const fetchMock = mockFetch();
      respondWithJson(fetchMock, 200, { status: 200, data: [] });
      const session = makeSession('manager');
      saveSession(session);
      renderProvider();

      await request('/products');

      expect(sentRequest(fetchMock).headers.get('Authorization')).toBe(
        `Bearer ${session.token}`,
      );
    });

    it('tras cerrar sesión, las peticiones salen sin token', async () => {
      const fetchMock = mockFetch();
      respondWithJson(fetchMock, 200, { status: 200, data: [] });
      saveSession(makeSession('admin'));
      renderProvider();
      act(() => {
        auth.signOut();
      });

      await request('/products');

      expect(sentRequest(fetchMock).headers.has('Authorization')).toBe(false);
    });

    it('al desmontar el proveedor, el cliente deja de usar la sesión', async () => {
      const fetchMock = mockFetch();
      respondWithJson(fetchMock, 200, { status: 200, data: [] });
      saveSession(makeSession('admin'));
      renderProvider().unmount();

      await request('/products');

      expect(sentRequest(fetchMock).headers.has('Authorization')).toBe(false);
    });

    describe('un 401 de la API (HU-03.7)', () => {
      beforeEach(() => {
        const fetchMock = mockFetch();
        respondWithJson(fetchMock, 401, {
          status: 401,
          data: null,
          message: 'Token inválido',
        });
        saveSession(makeSession('admin'));
        renderProvider();
      });

      it('descarta la sesión y vuelve al login', async () => {
        await act(async () => {
          await request('/products').catch(() => undefined);
        });

        expect(auth.status).toBe('anonymous');
        expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
        expect(routerMock.replace).toHaveBeenCalledWith('/login');
      });

      it('muestra el mensaje de la API en un único toast (el del cliente, sin otro encima)', async () => {
        await act(async () => {
          await request('/products').catch(() => undefined);
        });

        expect(getNotifications().map((n) => n.message)).toEqual([
          'Token inválido',
        ]);
      });

      it('el 401 del propio login no cierra una sesión que ya existiera', async () => {
        await act(async () => {
          await request('/auth/login', { auth: false }).catch(() => undefined);
        });

        expect(auth.status).toBe('authenticated');
        expect(routerMock.replace).not.toHaveBeenCalled();
      });
    });

    it('un 403 no descarta la sesión', async () => {
      const fetchMock = mockFetch();
      fetchMock.mockResolvedValue(
        jsonResponse(403, { status: 403, data: null, message: 'Sin permisos' }),
      );
      saveSession(makeSession('manager'));
      renderProvider();

      await act(async () => {
        await request('/products', { method: 'POST' }).catch(() => undefined);
      });

      expect(auth.status).toBe('authenticated');
    });
  });

  describe('useAuth', () => {
    it('fuera de un AuthProvider lanza un error que dice qué falta', () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined);

      expect(() => render(<Capture onRender={() => undefined} />)).toThrow(
        'useAuth debe usarse dentro de un AuthProvider',
      );
    });
  });
});
