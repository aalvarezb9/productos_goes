import type { Role, Session } from '@/auth/types';

/** base64url del texto codificado en UTF-8, como lo hace un JWT real (`btoa` solo escribe Latin-1). */
function base64Url(text: string): string {
  const utf8 = encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex as string, 16)),
  );
  return btoa(utf8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Un JWT con la forma de los de la API (cabecera, payload y firma), con la firma de relleno. */
export function makeJwt(payload: Record<string, unknown>): string {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  return `${header}.${base64Url(JSON.stringify(payload))}.firma`;
}

export function makeSession(
  role: Role,
  username = `${role}@prueba.local`,
): Session {
  return { token: makeJwt({ sub: 1, role }), username, role };
}
