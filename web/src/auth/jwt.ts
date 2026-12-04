/*
 * Lectura del payload de un JWT en el navegador, con `atob` y sin librerías.
 *
 * NO verifica la firma: el Front no puede (el secreto lo valida la API en cada
 * petición). Lo que se lee de aquí solo sirve para decidir qué se muestra, así
 * que un token manipulado a mano solo mostraría botones que la API rechazaría
 * con un 403.
 */
import { isRole } from './permissions';
import type { Role } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** base64url (`-` y `_`, sin relleno) a texto UTF-8. Lanza si no es base64 válido. */
function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    '=',
  );
  const binary = atob(padded);
  const percentEncoded = Array.from(
    binary,
    (char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`,
  ).join('');
  return decodeURIComponent(percentEncoded);
}

/** El payload del token, o `null` si el token no tiene la forma de un JWT legible. */
export function decodeJwtPayload(
  token: string,
): Record<string, unknown> | null {
  const segments = token.split('.');
  if (segments.length !== 3) {
    return null;
  }
  try {
    const payload: unknown = JSON.parse(decodeBase64Url(segments[1]));
    return isRecord(payload) ? payload : null;
  } catch {
    return null;
  }
}

/** El rol que lleva el token, o `null` si no lleva uno que la aplicación conozca. */
export function roleFromToken(token: string): Role | null {
  const role = decodeJwtPayload(token)?.role;
  return isRole(role) ? role : null;
}
