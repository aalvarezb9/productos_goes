import { request } from './client';

export interface LoginCredentials {
  username: string;
  password: string;
}

/** La API responde `{ accessToken }` directamente, sin la envoltura `{ status, data }`. */
export interface LoginResponse {
  accessToken: string;
}

/**
 * `GET /auth/login?username=&password=` (el PDF lo pide así). `auth: false`: no
 * lleva token, y su 401 ("Usuario no existe", "Contraseña incorrecta") no
 * significa una sesión caducada.
 */
export function login({
  username,
  password,
}: LoginCredentials): Promise<LoginResponse> {
  return request<LoginResponse>('/auth/login', {
    auth: false,
    query: { username, password },
  });
}
