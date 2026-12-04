/*
 * Ayudantes tipados para simular `fetch` en las pruebas (sin `any` y sin una
 * dependencia nueva). Cada prueba declara qué responde la API y después
 * inspecciona lo que el código envió.
 */

export type FetchMock = jest.MockedFunction<typeof fetch>;

/** Sustituye `fetch` por una simulación y la devuelve. */
export function mockFetch(): FetchMock {
  const mock: FetchMock = jest.fn();
  global.fetch = mock;
  return mock;
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function textResponse(status: number, text: string): Response {
  return new Response(text, { status });
}

/** Cada llamada recibe una respuesta nueva: el cuerpo de una `Response` solo se puede leer una vez. */
export function respondWith(mock: FetchMock, build: () => Response): void {
  mock.mockImplementation(() => Promise.resolve(build()));
}

export function respondWithJson(
  mock: FetchMock,
  status: number,
  body: unknown,
): void {
  respondWith(mock, () => jsonResponse(status, body));
}

/** Lo que el código envió en una llamada a `fetch`. */
export interface SentRequest {
  url: string;
  pathname: string;
  method: string;
  headers: Headers;
  body: unknown;
}

/** Lee los argumentos de una llamada a `fetch` como una petición. */
export function parseRequest(
  input: Parameters<typeof fetch>[0],
  init: Parameters<typeof fetch>[1],
): SentRequest {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  return {
    url,
    pathname: new URL(url).pathname,
    method: init?.method ?? 'GET',
    headers: new Headers(init?.headers),
    body:
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as unknown)
        : undefined,
  };
}

export function sentRequest(mock: FetchMock, callIndex = 0): SentRequest {
  const [input, init] = mock.mock.calls[callIndex];
  return parseRequest(input, init);
}

/** Todas las peticiones que recibió una ruta, en orden. */
export function requestsTo(
  mock: FetchMock,
  method: string,
  pathname: string,
): SentRequest[] {
  return mock.mock.calls
    .map(([input, init]) => parseRequest(input, init))
    .filter((sent) => sent.method === method && sent.pathname === pathname);
}

/** Una ruta simulada: método y ruta exacta, y cómo responde. */
export interface MockRoute {
  method: string;
  /** Ruta exacta, por ejemplo `/products/7`. */
  pathname: string;
  respond: (request: SentRequest) => Response | Promise<Response>;
}

/**
 * Responde cada petición según su método y ruta. Una petición a una ruta que la
 * prueba no declaró falla con un error claro, en lugar de recibir una respuesta
 * cualquiera.
 */
export function mockRoutes(routes: MockRoute[]): FetchMock {
  const mock = mockFetch();
  mock.mockImplementation((input, init) => {
    const sent = parseRequest(input, init);
    const route = routes.find(
      (candidate) =>
        candidate.method === sent.method &&
        candidate.pathname === sent.pathname,
    );
    if (!route) {
      return Promise.reject(
        new Error(
          `Ruta sin simular en la prueba: ${sent.method} ${sent.pathname}`,
        ),
      );
    }
    return Promise.resolve(route.respond(sent));
  });
  return mock;
}

/** `{ status: 200, data }`, como responde la API. */
export function ok(data: unknown): Response {
  return jsonResponse(200, { status: 200, data });
}

/** `{ status, data: null, message, detail? }`, como responde la API en un error. */
export function failure(
  status: number,
  message: string,
  detail?: string,
): Response {
  return jsonResponse(status, { status, data: null, message, detail });
}
