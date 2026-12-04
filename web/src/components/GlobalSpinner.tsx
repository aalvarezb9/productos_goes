'use client';

import type { JSX } from 'react';
import Spinner from 'react-bootstrap/Spinner';
import { useIsLoading } from '@/hooks/useIsLoading';

/**
 * Por encima de los modales de Bootstrap (1055) y por debajo de los toasts
 * (1090): mientras se espera una respuesta se puede seguir leyendo y cerrando
 * un aviso.
 */
const OVERLAY_Z_INDEX = 1085;

/**
 * Indicador de carga único de toda la aplicación, montado una sola vez en el
 * `layout`. Cubre la pantalla mientras haya alguna petición en curso, así que
 * tampoco se puede pulsar dos veces un botón mientras se espera.
 */
export function GlobalSpinner(): JSX.Element | null {
  const isLoading = useIsLoading();

  if (!isLoading) {
    return null;
  }

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-white bg-opacity-50"
      style={{ zIndex: OVERLAY_Z_INDEX }}
    >
      <Spinner animation="border" role="status" variant="primary">
        <span className="visually-hidden">Cargando…</span>
      </Spinner>
    </div>
  );
}
