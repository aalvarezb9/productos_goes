/*
 * Sustituto de `next/navigation` para las pruebas (se activa en jest.setup.ts):
 * fuera de Next no hay un router montado. Las pruebas importan `routerMock`
 * para comprobar a dónde se redirigió y `paramsMock` para fijar los parámetros
 * de la ruta (por ejemplo el `id` de `/products/[id]`).
 */

export const routerMock = {
  replace: jest.fn<void, [string]>(),
  push: jest.fn<void, [string]>(),
  back: jest.fn<void, []>(),
};

export const paramsMock: { current: Record<string, string> } = { current: {} };

export function useRouter(): typeof routerMock {
  return routerMock;
}

export function useParams(): Record<string, string> {
  return paramsMock.current;
}

export function usePathname(): string {
  return '/';
}

export function resetRouterMock(): void {
  routerMock.replace.mockClear();
  routerMock.push.mockClear();
  routerMock.back.mockClear();
  paramsMock.current = {};
}
