'use client';

import { useCallback, useEffect, useState } from 'react';

export type RemoteData<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error' };

const LOADING = { status: 'loading' } as const;

/**
 * Carga datos al montar el componente y permite repetir la carga. `load` debe
 * ser estable (una función de módulo o un `useCallback`): al cambiar se vuelve a
 * cargar. El aviso del error ya lo mostró el cliente HTTP en un toast; aquí solo
 * queda el estado para que la pantalla lo explique.
 */
export function useRemoteData<T>(load: () => Promise<T>): {
  state: RemoteData<T>;
  reload: () => void;
} {
  const [state, setState] = useState<RemoteData<T>>(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void load().then(
      (data) => {
        if (!cancelled) {
          setState({ status: 'ready', data });
        }
      },
      () => {
        if (!cancelled) {
          setState({ status: 'error' });
        }
      },
    );
    // Si el componente se desmonta (o `load` cambia), se ignora la respuesta tardía.
    return () => {
      cancelled = true;
    };
  }, [load, attempt]);

  const reload = useCallback((): void => {
    setState(LOADING);
    setAttempt((current) => current + 1);
  }, []);

  return { state, reload };
}
