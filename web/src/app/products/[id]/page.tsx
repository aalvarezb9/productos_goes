'use client';

import type { JSX } from 'react';
import { useParams } from 'next/navigation';
import { AuthenticatedPage } from '@/components/AuthenticatedPage';
import { ProductDetail } from '@/components/ProductDetail';

export default function ProductDetailPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();

  return (
    <AuthenticatedPage title="Detalle del producto">
      {/* La clave hace que al cambiar de producto se empiece de nuevo desde "cargando". */}
      <ProductDetail key={id} id={id} />
    </AuthenticatedPage>
  );
}
