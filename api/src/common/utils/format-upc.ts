const UPC_LENGTH = 12;

/**
 * El UPC se guarda como número (`BIGINT`) y por eso pierde los ceros
 * iniciales; al mostrarlo se rellena de nuevo hasta los 12 dígitos.
 */
export function formatUpc(value: string): string {
  return value.padStart(UPC_LENGTH, '0');
}
