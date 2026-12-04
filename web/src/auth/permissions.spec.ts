import { PERMISSIONS, can, isRole } from './permissions';
import type { Action, Role } from './types';

const ALL_ACTIONS: Action[] = ['view', 'create', 'edit', 'delete'];

describe('permissions', () => {
  it('es una tabla Map de rol a Set de acciones, para consultar en O(1)', () => {
    expect(PERMISSIONS).toBeInstanceOf(Map);
    PERMISSIONS.forEach((actions) => expect(actions).toBeInstanceOf(Set));
  });

  describe('can', () => {
    it.each(ALL_ACTIONS)('el admin puede %s', (action) => {
      expect(can('admin', action)).toBe(true);
    });

    it('el manager solo puede ver', () => {
      expect(can('manager', 'view')).toBe(true);
      expect(can('manager', 'create')).toBe(false);
      expect(can('manager', 'edit')).toBe(false);
      expect(can('manager', 'delete')).toBe(false);
    });

    it.each([null, undefined])('sin sesión (%s) no se puede nada', (role) => {
      ALL_ACTIONS.forEach((action) => expect(can(role, action)).toBe(false));
    });

    it('un rol que la tabla no conoce no puede nada', () => {
      const unknown = 'superusuario' as Role;

      ALL_ACTIONS.forEach((action) => expect(can(unknown, action)).toBe(false));
    });

    it('la tabla tiene exactamente los dos roles de la API', () => {
      expect([...PERMISSIONS.keys()].sort()).toEqual(['admin', 'manager']);
    });
  });

  describe('isRole', () => {
    it.each(['admin', 'manager'])('%s es un rol', (value) => {
      expect(isRole(value)).toBe(true);
    });

    it.each([
      'ADMIN',
      'Admin',
      'superusuario',
      '',
      null,
      undefined,
      1,
      {},
      ['admin'],
    ])('%p no es un rol', (value) => {
      expect(isRole(value)).toBe(false);
    });
  });
});
