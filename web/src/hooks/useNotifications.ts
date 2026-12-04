'use client';

import { useSyncExternalStore } from 'react';
import {
  getNotifications,
  subscribe,
  type AppNotification,
} from '@/notifications/notification-store';

const NO_NOTIFICATIONS: readonly AppNotification[] = [];

/** Las notificaciones visibles ahora mismo, de la más antigua a la más reciente. */
export function useNotifications(): readonly AppNotification[] {
  return useSyncExternalStore(
    subscribe,
    getNotifications,
    () => NO_NOTIFICATIONS,
  );
}
