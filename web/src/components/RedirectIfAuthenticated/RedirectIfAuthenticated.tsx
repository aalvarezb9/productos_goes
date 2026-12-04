'use client';

import { useEffect, type JSX, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes';
import { SessionLoading } from '@/components/SessionLoading';

/**
 * Para pantallas que solo tienen sentido sin sesión (el login): quien ya la
 * tiene va al listado. Mientras se lee la sesión muestra el estado de carga,
 * no el contenido, para no enseñar el formulario por un instante.
 */
export function RedirectIfAuthenticated({
  children,
}: {
  children: ReactNode;
}): JSX.Element | null {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(ROUTES.products);
    }
  }, [status, router]);

  if (status === 'loading') {
    return <SessionLoading />;
  }

  return status === 'anonymous' ? <>{children}</> : null;
}
