'use client';

import { useSyncExternalStore } from 'react';
import { getPendingCount, subscribe } from '@/api/request-tracker';

/** `true` mientras haya al menos una petición al backend en curso. */
export function useIsLoading(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => getPendingCount() > 0,
    () => false,
  );
}
