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
  method: string;
  headers: Headers;
  body: unknown;
}

export function sentRequest(mock: FetchMock, callIndex = 0): SentRequest {
  const [input, init] = mock.mock.calls[callIndex];
  return {
    url:
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url,
    method: init?.method ?? 'GET',
    headers: new Headers(init?.headers),
    body:
      typeof init?.body === 'string'
        ? (JSON.parse(init.body) as unknown)
        : undefined,
  };
}
