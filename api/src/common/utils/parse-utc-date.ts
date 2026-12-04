const UTC_ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

/**
 * Construye una fecha UTC a partir de `[año, mes, día, hora, minuto, segundo?]`
 * y devuelve `null` si algún componente se desborda (30 de febrero, hora 24…).
 */
export function buildUtcDate(parts: number[]): Date | null {
  const [year, month, day, hour, minute, second = 0] = parts;
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const matches =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second;
  return matches ? date : null;
}

/**
 * Lee una fecha en el formato que exige el enunciado, UTC ISO 8601 sin
 * milisegundos (`2026-01-15T14:30:00Z`). Es la inversa de `formatUtcDate`.
 * Devuelve `null` si el formato no coincide o la fecha no existe.
 */
export function parseUtcDate(value: string): Date | null {
  const match = UTC_ISO.exec(value);
  return match ? buildUtcDate(match.slice(1).map(Number)) : null;
}
