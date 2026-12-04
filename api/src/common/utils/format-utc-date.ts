/**
 * Fecha en UTC ISO 8601 sin milisegundos (`2026-01-15T14:30:00Z`), el formato
 * que el enunciado exige para recibir y devolver fechas. `toISOString()`
 * añade `.000`, que aquí se descarta.
 */
export function formatUtcDate(date: Date): string {
  return `${date.toISOString().slice(0, 19)}Z`;
}
