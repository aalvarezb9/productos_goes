import { Normalization } from './classified-row.interface';

/** Cuántos registros se crearon y cuántos ya existían (se ignoran por su clave única). */
export interface LoadCounts {
  created: number;
  existing: number;
}

export interface NormalizedSummary {
  line: number;
  changes: Normalization[];
}

export interface RejectedSummary {
  line: number;
  reason: string;
  rawLine: string;
}

/** Resultado de la carga inicial, pensado para mostrarse a quien la ejecuta. */
export interface LoadSummary {
  /** Filas de datos del CSV, sin el encabezado. */
  totalRows: number;
  categories: LoadCounts;
  subcategories: LoadCounts;
  products: LoadCounts;
  /** Filas apartadas en `load_rejects`. */
  rejects: LoadCounts;
  users: LoadCounts;
  /** Filas que se cargaron después de una corrección inequívoca. */
  normalized: NormalizedSummary[];
  /** Filas que no pasaron las validaciones, con su línea y su motivo. */
  rejected: RejectedSummary[];
}
