'use client';

import type { JSX, ReactNode } from 'react';
import Container from 'react-bootstrap/Container';
import type { Action } from '@/auth/types';
import { AppNavbar } from '@/components/AppNavbar';
import { RequireAuth } from '@/components/RequireAuth';

/**
 * Estructura común de las pantallas con sesión: guard de ruta (con la acción
 * requerida, si la hay), barra superior y título. Cada pantalla solo aporta su
 * contenido, sin repetir esto.
 */
export function AuthenticatedPage({
  title,
  action,
  children,
}: {
  title: string;
  action?: Action;
  children: ReactNode;
}): JSX.Element {
  return (
    <RequireAuth action={action}>
      <AppNavbar />
      <Container className="pb-5">
        <h1 className="h4 mb-3">{title}</h1>
        {children}
      </Container>
    </RequireAuth>
  );
}
