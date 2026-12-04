import { act, renderHook } from '@testing-library/react';
import { track } from '@/api/request-tracker';
import { useIsLoading } from './useIsLoading';

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('useIsLoading', () => {
  it('es false cuando no hay peticiones', () => {
    const { result } = renderHook(() => useIsLoading());

    expect(result.current).toBe(false);
  });

  it('pasa a true en cuanto hay una petición y vuelve a false al terminar', async () => {
    const { result } = renderHook(() => useIsLoading());
    const request = deferred();
    let tracked!: Promise<void>;

    act(() => {
      tracked = track(() => request.promise);
    });
    expect(result.current).toBe(true);

    await act(async () => {
      request.resolve();
      await tracked;
    });
    expect(result.current).toBe(false);
  });

  it('con dos peticiones simultáneas sigue en true hasta que termina la última', async () => {
    const { result } = renderHook(() => useIsLoading());
    const first = deferred();
    const second = deferred();
    let trackedFirst!: Promise<void>;
    let trackedSecond!: Promise<void>;

    act(() => {
      trackedFirst = track(() => first.promise);
      trackedSecond = track(() => second.promise);
    });

    await act(async () => {
      first.resolve();
      await trackedFirst;
    });
    expect(result.current).toBe(true);

    await act(async () => {
      second.resolve();
      await trackedSecond;
    });
    expect(result.current).toBe(false);
  });

  it('refleja las peticiones que ya estaban en curso cuando se monta', async () => {
    const request = deferred();
    let tracked!: Promise<void>;
    act(() => {
      tracked = track(() => request.promise);
    });

    const { result } = renderHook(() => useIsLoading());

    expect(result.current).toBe(true);
    await act(async () => {
      request.resolve();
      await tracked;
    });
  });
});
