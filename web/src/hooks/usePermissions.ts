'use client';

import { useMemo } from 'react';
import { can } from '@/auth/permissions';
import type { Action, Role } from '@/auth/types';
import { useAuth } from './useAuth';

export interface Permissions {
  role: Role | null;
  /** Si el rol de la sesión puede hacer la acción. Sin sesión, nunca. */
  can: (action: Action) => boolean;
}

export function usePermissions(): Permissions {
  const { session } = useAuth();
  const role = session?.role ?? null;

  return useMemo(
    () => ({ role, can: (action: Action): boolean => can(role, action) }),
    [role],
  );
}
