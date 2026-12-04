'use client';

import { useEffect, type JSX } from 'react';
import { useRouter } from 'next/navigation';
import { SessionLoading } from '@/components/SessionLoading';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes';

/** La raíz no tiene contenido propio: lleva al listado si hay sesión y al login si no. */
export default function HomePage(): JSX.Element {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(ROUTES.products);
    } else if (status === 'anonymous') {
      router.replace(ROUTES.login);
    }
  }, [status, router]);

  return <SessionLoading />;
}
