'use client';

import type { JSX } from 'react';
import { AuthenticatedPage } from '@/components/AuthenticatedPage';
import { ProductsTable } from '@/components/ProductsTable';

export default function ProductsPage(): JSX.Element {
  return (
    <AuthenticatedPage title="Productos">
      <ProductsTable />
    </AuthenticatedPage>
  );
}
