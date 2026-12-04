'use client';

import type { JSX } from 'react';
import Container from 'react-bootstrap/Container';

/** Página provisional: la sustituye la redirección de la raíz cuando exista la sesión (F7). */
export default function HomePage(): JSX.Element {
  return (
    <Container className="py-5">
      <h1 className="h3">Catálogo de Productos UPC</h1>
      <p className="text-muted mb-0">Front en construcción.</p>
    </Container>
  );
}
