export type Role = 'admin' | 'manager';

/** Lo que un rol puede hacer con los productos. */
export type Action = 'view' | 'create' | 'edit' | 'delete';

/** Sesión guardada en `localStorage`. */
export interface Session {
  token: string;
  /** El que se escribió en el login: el token solo lleva `sub` y `role`. */
  username: string;
  role: Role;
}
