import { makeJwt, makeSession } from '@/testing/session-fixtures';
import {
  SESSION_STORAGE_KEY,
  clearSession,
  loadSession,
  saveSession,
} from './session-storage';

describe('session-storage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('guarda toda la sesión bajo una única clave', () => {
    const session = makeSession('admin', 'admin@prueba.local');

    saveSession(session);

    expect(localStorage.length).toBe(1);
    expect(
      JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) as string),
    ).toEqual({
      token: session.token,
      username: 'admin@prueba.local',
      role: 'admin',
    });
  });

  describe('loadSession', () => {
    it('devuelve null si no hay sesión guardada', () => {
      expect(loadSession()).toBeNull();
    });

    it.each(['admin', 'manager'] as const)(
      'devuelve la sesión guardada como %s, con su usuario y su rol',
      (role) => {
        const session = makeSession(role, `${role}@prueba.local`);
        saveSession(session);

        expect(loadSession()).toEqual(session);
      },
    );

    it.each([
      ['no es JSON', '{esto no es json'],
      ['es null', 'null'],
      ['es un número', '7'],
      ['es un arreglo', '[]'],
      ['está vacío', ''],
    ])('devuelve null si lo guardado %s', (_caso, raw) => {
      localStorage.setItem(SESSION_STORAGE_KEY, raw);

      expect(loadSession()).toBeNull();
    });

    it.each([
      ['sin token', { username: 'a', role: 'admin' }],
      ['con el token vacío', { token: '', username: 'a', role: 'admin' }],
      [
        'con un token que no es texto',
        { token: 7, username: 'a', role: 'admin' },
      ],
      ['sin usuario', { token: makeJwt({ role: 'admin' }), role: 'admin' }],
      [
        'con el usuario vacío',
        { token: makeJwt({ role: 'admin' }), username: '', role: 'admin' },
      ],
      ['sin rol', { token: makeJwt({ role: 'admin' }), username: 'a' }],
      [
        'con un rol desconocido',
        { token: makeJwt({ role: 'admin' }), username: 'a', role: 'root' },
      ],
    ])('devuelve null si la sesión guardada viene %s', (_caso, stored) => {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stored));

      expect(loadSession()).toBeNull();
    });

    it('devuelve null si el rol guardado no es el que lleva el token', () => {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          token: makeJwt({ sub: 2, role: 'manager' }),
          username: 'manager@prueba.local',
          role: 'admin',
        }),
      );

      expect(loadSession()).toBeNull();
    });

    it('devuelve null si el token no es legible', () => {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ token: 'basura', username: 'a', role: 'admin' }),
      );

      expect(loadSession()).toBeNull();
    });

    it('ignora los campos que no conoce', () => {
      const session = makeSession('manager');
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ ...session, extra: 'x' }),
      );

      expect(loadSession()).toEqual(session);
    });
  });

  describe('clearSession', () => {
    it('borra la sesión guardada', () => {
      saveSession(makeSession('admin'));

      clearSession();

      expect(loadSession()).toBeNull();
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it('no toca otras claves de la página', () => {
      localStorage.setItem('otra', 'cosa');
      saveSession(makeSession('admin'));

      clearSession();

      expect(localStorage.getItem('otra')).toBe('cosa');
    });

    it('sin sesión guardada no falla', () => {
      expect(() => clearSession()).not.toThrow();
    });
  });

  describe('localStorage no disponible (navegación privada, datos bloqueados)', () => {
    const denied = (): never => {
      throw new DOMException('acceso denegado', 'SecurityError');
    };

    it('leer no lanza y se comporta como sin sesión', () => {
      jest.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);

      expect(loadSession()).toBeNull();
    });

    it('guardar no lanza', () => {
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);

      expect(() => saveSession(makeSession('admin'))).not.toThrow();
    });

    it('borrar no lanza', () => {
      jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(denied);

      expect(() => clearSession()).not.toThrow();
    });

    it('ni siquiera acceder a window.localStorage rompe la aplicación', () => {
      jest.spyOn(window, 'localStorage', 'get').mockImplementation(denied);

      expect(loadSession()).toBeNull();
      expect(() => saveSession(makeSession('admin'))).not.toThrow();
      expect(() => clearSession()).not.toThrow();
    });
  });
});
