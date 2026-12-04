/*
 * Cliente HTTP único del Front: toda petición al backend pasa por `request`.
 * Por eso `fetch` solo se usa aquí (lo impone ESLint) y ninguna petición, ni
 * presente ni futura, puede quedarse sin indicador de carga ni sin toast de
 * error.
 */
import { notify } from '@/notifications/notification-store';
import { ApiError } from './errors';
import { track } from './request-tracker';
import type { ApiFailure, ApiSuccess } from './types';

const DEFAULT_API_URL = 'http://localhost:3000';
const NETWORK_ERROR_MESSAGE = 'No se pudo conectar con el servidor';
const INVALID_RESPONSE_MESSAGE = 'La respuesta del servidor no es válida';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';

export interface RequestOptions {
  method?: HttpMethod;
  /** Parámetros de la URL. Se codifican; no se concatenan a mano. */
  query?: Readonly<Record<string, string>>;
  /** Campos del cuerpo (solo escrituras). El token de la sesión se añade solo. */
  body?: Readonly<Record<string, unknown>>;
  /** `false` en el login: no lleva token y su 401 no significa sesión caducada. */
  auth?: boolean;
}

/** Lo que el cliente necesita saber de la sesión, sin depender de ella. */
export interface ClientHooks {
  getToken: () => string | null;
  /** La API rechazó el token (401) en una ruta autenticada. */
  onUnauthorized: () => void;
}

const DEFAULT_HOOKS: ClientHooks = {
  getToken: () => null,
  onUnauthorized: () => undefined,
};

let hooks: ClientHooks = DEFAULT_HOOKS;

/** La sesión (F6) registra aquí cómo leer el token y qué hacer ante un 401. */
export function configureClient(next: Partial<ClientHooks>): void {
  hooks = { ...hooks, ...next };
}

/** Solo para las pruebas. */
export function resetClient(): void {
  hooks = DEFAULT_HOOKS;
}

function apiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL;
}

function jwtSecret(): string {
  const secret = process.env.NEXT_PUBLIC_JWT_SECRET;
  if (!secret) {
    throw new Error('NEXT_PUBLIC_JWT_SECRET no está configurada');
  }
  return secret;
}

function buildUrl(path: string, query: RequestOptions['query']): string {
  const url = `${apiUrl()}${path}`;
  if (!query) {
    return url;
  }
  return `${url}?${new URLSearchParams(query).toString()}`;
}

function buildInit(options: RequestOptions): RequestInit {
  const { method = 'GET', body, auth = true } = options;
  const token = auth ? hooks.getToken() : null;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Jwt-Secret': jwtSecret(),
  };

  if (method === 'GET') {
    // Las lecturas (y el borrado, que también es un GET) no tienen cuerpo.
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return { method, headers };
  }

  // Las escrituras llevan el token en el cuerpo, como pide el PDF.
  headers['Content-Type'] = 'application/json';
  const payload = token ? { ...body, token } : { ...body };
  return { method, headers, body: JSON.stringify(payload) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSuccessEnvelope(value: unknown): value is ApiSuccess<unknown> {
  return isRecord(value) && typeof value.status === 'number' && 'data' in value;
}

function isFailureEnvelope(value: unknown): value is ApiFailure {
  return isRecord(value) && typeof value.message === 'string';
}

/** `undefined` si el cuerpo está vacío o no es JSON. */
async function readJson(response: Response): Promise<unknown> {
  try {
    const text = await response.text();
    return text ? (JSON.parse(text) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

function toApiError(status: number, body: unknown): ApiError {
  if (isFailureEnvelope(body)) {
    return new ApiError(status, body.message, body.detail);
  }
  return new ApiError(status, `La solicitud falló (HTTP ${status})`);
}

/** Muestra el toast del error. Nada más lo hace: las pantallas no tienen que acordarse. */
function reportError(error: ApiError): void {
  notify.error(error.message, error.detail);
}

async function send(path: string, options: RequestOptions): Promise<unknown> {
  const url = buildUrl(path, options.query);
  const init = buildInit(options);

  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    const failure = new ApiError(0, NETWORK_ERROR_MESSAGE);
    reportError(failure);
    throw failure;
  }

  const body = await readJson(response);

  if (!response.ok) {
    const failure = toApiError(response.status, body);
    reportError(failure);
    if (response.status === 401 && options.auth !== false) {
      hooks.onUnauthorized();
    }
    throw failure;
  }

  if (body === undefined) {
    const failure = new ApiError(response.status, INVALID_RESPONSE_MESSAGE);
    reportError(failure);
    throw failure;
  }

  // Acepta la envoltura `{ status, data }` y el cuerpo directo (el login).
  return isSuccessEnvelope(body) ? body.data : body;
}

/**
 * Hace una petición a la API. El tipo `T` lo declara quien llama (los DTOs de
 * la API están en `types.ts` y junto a cada función de endpoint); el cliente
 * no valida la forma de `data`, solo la envoltura.
 */
export function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return track(() => send(path, options)) as Promise<T>;
}
