'use client';

import type { JSX } from 'react';
import Container from 'react-bootstrap/Container';
import { AppNavbar } from '@/components/AppNavbar';
import { RequireAuth } from '@/components/RequireAuth';

/** Provisional: el listado real (tabla, permisos por acción) llega en F8. */
export default function ProductsPage(): JSX.Element {
  return (
    <RequireAuth>
      <AppNavbar />
      <Container>
        <h1 className="h4">Productos</h1>
      </Container>
    </RequireAuth>
  );
}
