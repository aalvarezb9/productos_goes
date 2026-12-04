/*
 * La sesión vive en `localStorage` bajo una única clave. Toda lectura y
 * escritura va protegida: en navegación privada o con los datos bloqueados
 * `localStorage` puede lanzar, y la aplicación debe comportarse entonces como
 * sin sesión en lugar de romperse.
 */
import { roleFromToken } from './jwt';
import { isRole } from './permissions';
import type { Session } from './types';

export const SESSION_STORAGE_KEY = 'upc.session';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

/**
 * Valida lo guardado. El rol debe coincidir con el que lleva el token: así un
 * valor corrupto o editado a mano no da un rol que el token no respalda.
 */
function parseSession(value: unknown): Session | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const { token, username, role } = value as Record<string, unknown>;
  if (
    !isNonEmptyString(token) ||
    !isNonEmptyString(username) ||
    !isRole(role)
  ) {
    return null;
  }
  return roleFromToken(token) === role ? { token, username, role } : null;
}

export function loadSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? parseSession(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Sin almacenamiento la sesión dura lo que dure la página: no es un error.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Nada que borrar si no hay almacenamiento.
  }
}
