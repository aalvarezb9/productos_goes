'use client';

import type { JSX, ReactNode } from 'react';
import type { Action } from '@/auth/types';
import { usePermissions } from '@/hooks/usePermissions';

/**
 * Envuelve todo botón, enlace o columna restringida. Sin permiso no renderiza
 * nada: el elemento no existe en la página (se oculta, no se deshabilita ni se
 * esconde con estilos). Solo es experiencia de usuario; la API impone el 403.
 */
export function Can({
  action,
  children,
}: {
  action: Action;
  children: ReactNode;
}): JSX.Element | null {
  const { can } = usePermissions();

  return can(action) ? <>{children}</> : null;
}
