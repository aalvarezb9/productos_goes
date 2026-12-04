/** Producto de una fila del CSV ya validada y normalizada. */
export interface ParsedProduct {
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

/** Cambio aplicado a un campo para poder cargar la fila. */
export interface Normalization {
  field: string;
  from: string;
  to: string;
}

/** Fila que se cargó tal como venía. */
export interface ValidRow {
  kind: 'valid';
  line: number;
  product: ParsedProduct;
}

/** Fila que se cargó después de una corrección inequívoca. */
export interface NormalizedRow {
  kind: 'normalized';
  line: number;
  product: ParsedProduct;
  changes: Normalization[];
}

/** Fila que no pasó las validaciones y queda fuera de `products`. */
export interface RejectedRow {
  kind: 'rejected';
  line: number;
  rawLine: string;
  reason: string;
}

export type LoadedRow = ValidRow | NormalizedRow;

/** Resultado de clasificar una fila de datos del CSV. */
export type ClassifiedRow = LoadedRow | RejectedRow;
