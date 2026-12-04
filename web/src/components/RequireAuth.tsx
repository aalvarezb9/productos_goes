'use client';

import { useEffect, type JSX, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Spinner from 'react-bootstrap/Spinner';
import { can } from '@/auth/permissions';
import type { Action } from '@/auth/types';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes';

/**
 * Guarda de ruta en el cliente. Sin sesión lleva a `/login`; con sesión pero
 * sin la acción que la pantalla exige (por ejemplo `create` para `/products/new`)
 * lleva al listado. Mientras se lee la sesión no muestra nada ni redirige, para
 * no mandar al login a quien sí tiene sesión. Es solo experiencia de usuario:
 * la API impone los permisos.
 */
export function RequireAuth({
  action,
  children,
}: {
  action?: Action;
  children: ReactNode;
}): JSX.Element | null {
  const { status, session } = useAuth();
  const router = useRouter();
  const allowed =
    status === 'authenticated' && (!action || can(session?.role, action));

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace(ROUTES.login);
    } else if (status === 'authenticated' && !allowed) {
      router.replace(ROUTES.products);
    }
  }, [status, allowed, router]);

  if (status === 'loading') {
    return (
      <div className="d-flex justify-content-center py-5">
        <Spinner animation="border" role="status" variant="primary">
          <span className="visually-hidden">Cargando sesión…</span>
        </Spinner>
      </div>
    );
  }

  return allowed ? <>{children}</> : null;
}
