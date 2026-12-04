/*
 * Sustituto de `next/navigation` para las pruebas (se activa en jest.setup.ts):
 * fuera de Next no hay un router montado. Las pruebas importan `routerMock`
 * para comprobar a dónde se redirigió.
 */

export const routerMock = {
  replace: jest.fn<void, [string]>(),
  push: jest.fn<void, [string]>(),
  back: jest.fn<void, []>(),
};

export function useRouter(): typeof routerMock {
  return routerMock;
}

export function usePathname(): string {
  return '/';
}

export function resetRouterMock(): void {
  routerMock.replace.mockClear();
  routerMock.push.mockClear();
  routerMock.back.mockClear();
}
