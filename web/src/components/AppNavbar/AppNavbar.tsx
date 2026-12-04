'use client';

import type { JSX } from 'react';
import Button from 'react-bootstrap/Button';
import Container from 'react-bootstrap/Container';
import Navbar from 'react-bootstrap/Navbar';
import { useAuth } from '@/hooks/useAuth';

/** Barra superior de las pantallas con sesión: nombre de la aplicación, usuario con su rol y "Cerrar sesión". */
export function AppNavbar(): JSX.Element | null {
  const { session, signOut } = useAuth();

  if (!session) {
    return null;
  }

  return (
    <Navbar bg="dark" data-bs-theme="dark" className="mb-4">
      <Container>
        <Navbar.Brand>Catálogo de Productos UPC</Navbar.Brand>
        <div className="d-flex align-items-center gap-3">
          <Navbar.Text>
            {session.username} ({session.role})
          </Navbar.Text>
          <Button variant="outline-light" size="sm" onClick={signOut}>
            Cerrar sesión
          </Button>
        </div>
      </Container>
    </Navbar>
  );
}
