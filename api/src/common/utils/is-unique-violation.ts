import { QueryFailedError } from 'typeorm';

/** Código SQLSTATE de PostgreSQL para una violación de restricción única. */
const UNIQUE_VIOLATION = '23505';

/**
 * Indica si el error es una violación de una restricción `UNIQUE`. La unicidad
 * la garantiza el índice de la base, no una consulta previa: así tampoco hay
 * carrera entre dos peticiones simultáneas con el mismo valor.
 */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code ===
      UNIQUE_VIOLATION
  );
}
