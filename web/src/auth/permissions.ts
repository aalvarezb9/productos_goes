import type { Action, Role } from './types';

/*
 * Qué puede hacer cada rol. Refleja lo que impone la API (admin: consultar,
 * crear, editar y eliminar; manager: solo consultar). Es solo experiencia de
 * usuario: oculta lo que no se puede hacer, pero quien manda es la API, que
 * responde 403.
 *
 * Un Map de Set: consultar un permiso es O(1), sin recorrer listas de roles.
 */
export const PERMISSIONS: ReadonlyMap<Role, ReadonlySet<Action>> = new Map<
  Role,
  ReadonlySet<Action>
>([
  ['admin', new Set<Action>(['view', 'create', 'edit', 'delete'])],
  ['manager', new Set<Action>(['view'])],
]);

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && PERMISSIONS.has(value as Role);
}

/** Sin sesión (`null` o `undefined`) no se puede nada. */
export function can(role: Role | null | undefined, action: Action): boolean {
  return role ? (PERMISSIONS.get(role)?.has(action) ?? false) : false;
}
