import type { JSX } from 'react';
import Spinner from 'react-bootstrap/Spinner';

/** Estado de carga mientras se lee la sesión: evita mostrar el login por un instante. */
export function SessionLoading(): JSX.Element {
  return (
    <div className="d-flex justify-content-center py-5">
      <Spinner animation="border" role="status" variant="primary">
        <span className="visually-hidden">Cargando sesión…</span>
      </Spinner>
    </div>
  );
}
