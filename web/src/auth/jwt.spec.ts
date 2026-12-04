import { makeJwt } from '@/testing/session-fixtures';
import { decodeJwtPayload, roleFromToken } from './jwt';

describe('jwt', () => {
  describe('decodeJwtPayload', () => {
    it('lee el payload de un token con la forma de los de la API', () => {
      const token = makeJwt({ sub: 1, role: 'admin', iat: 1760000000 });

      expect(decodeJwtPayload(token)).toEqual({
        sub: 1,
        role: 'admin',
        iat: 1760000000,
      });
    });

    it('entiende base64url: guiones y guiones bajos, y sin relleno', () => {
      // `>>>???` produce `+` y `/` en base64, que base64url sustituye por `-` y `_`.
      const token = makeJwt({ marca: '>>>???' });

      expect(token.split('.')[1]).toMatch(/[-_]/);
      expect(token.split('.')[1]).not.toContain('=');
      expect(decodeJwtPayload(token)).toEqual({ marca: '>>>???' });
    });

    it('conserva los acentos del payload', () => {
      expect(decodeJwtPayload(makeJwt({ nombre: 'Ñandú' }))).toEqual({
        nombre: 'Ñandú',
      });
    });

    it.each([
      ['una cadena vacía', ''],
      ['un texto cualquiera', 'esto no es un token'],
      ['dos segmentos', 'aaa.bbb'],
      ['cuatro segmentos', 'a.b.c.d'],
      ['un payload que no es base64', 'aaa.@@@.ccc'],
      ['un payload que no es JSON', `aaa.${btoa('no es json')}.ccc`],
      ['un payload que es un arreglo', `aaa.${btoa('[1,2]')}.ccc`],
      ['un payload que es un número', `aaa.${btoa('7')}.ccc`],
      ['un payload que es null', `aaa.${btoa('null')}.ccc`],
    ])('devuelve null ante %s', (_caso, token) => {
      expect(decodeJwtPayload(token)).toBeNull();
    });

    it('no lanza nunca, aunque el token sea basura', () => {
      expect(() => decodeJwtPayload('%%%.%%%.%%%')).not.toThrow();
    });
  });

  describe('roleFromToken', () => {
    it.each(['admin', 'manager'] as const)(
      'devuelve el rol %s del payload',
      (role) => {
        expect(roleFromToken(makeJwt({ sub: 1, role }))).toBe(role);
      },
    );

    it.each([
      ['sin rol', { sub: 1 }],
      ['con un rol desconocido', { sub: 1, role: 'superusuario' }],
      ['con el rol en mayúsculas', { sub: 1, role: 'ADMIN' }],
      ['con un rol que no es texto', { sub: 1, role: 7 }],
      ['con un rol nulo', { sub: 1, role: null }],
    ])('devuelve null para un token %s', (_caso, payload) => {
      expect(roleFromToken(makeJwt(payload))).toBeNull();
    });

    it('devuelve null para un token ilegible', () => {
      expect(roleFromToken('basura')).toBeNull();
    });
  });
});
