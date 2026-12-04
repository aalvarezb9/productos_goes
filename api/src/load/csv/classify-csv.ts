import {
  ClassifiedRow,
  Normalization,
  ParsedProduct,
  RejectedRow,
} from '../interfaces/classified-row.interface';
import { CsvRecord, parseCsv } from './parse-csv';

const EXPECTED_HEADER = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
];
const EXPECTED_COLUMNS = EXPECTED_HEADER.length;
const UPC_LENGTH = 12;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;
const SLASH_DATE = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;

/** Fila que pasó las validaciones propias; falta cruzarla con las demás. */
interface Candidate {
  line: number;
  rawLine: string;
  product: ParsedProduct;
  changes: Normalization[];
}

type Parsed = Candidate | RejectedRow;

function isRejected(parsed: Parsed): parsed is RejectedRow {
  return 'reason' in parsed;
}

function reject(record: CsvRecord, reason: string): RejectedRow {
  return { kind: 'rejected', line: record.line, rawLine: record.raw, reason };
}

/** Construye una fecha UTC y comprueba que los componentes no se desborden. */
function utcDate(parts: number[]): Date | null {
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

function isoWithoutMillis(date: Date): string {
  return `${date.toISOString().slice(0, 19)}Z`;
}

interface ParsedDate {
  date: Date;
  normalized: boolean;
}

function parseDate(value: string): ParsedDate | null {
  const iso = ISO_DATE.exec(value);
  if (iso) {
    const date = utcDate(iso.slice(1).map(Number));
    return date ? { date, normalized: false } : null;
  }
  const slash = SLASH_DATE.exec(value);
  if (slash) {
    const [day, month, year, hour, minute] = slash.slice(1).map(Number);
    const date = utcDate([year, month, day, hour, minute]);
    return date ? { date, normalized: true } : null;
  }
  return null;
}

function upcRejection(upc: string): string | null {
  if (/^\d{12}$/.test(upc)) {
    return null;
  }
  if (/^\d+(\.\d+)?e[+-]?\d+$/i.test(upc)) {
    return 'UpcCode en notación científica';
  }
  if (/^\d+$/.test(upc)) {
    return `UpcCode de ${upc.length} dígitos (se esperan ${UPC_LENGTH})`;
  }
  return 'UpcCode no numérico';
}

/** Validaciones y normalizaciones propias de una fila, sin mirar las demás. */
function parseRecord(record: CsvRecord): Parsed {
  const changes: Normalization[] = [];
  let fields = record.fields;

  if (fields.length < EXPECTED_COLUMNS) {
    return reject(
      record,
      `Número de columnas inválido (${fields.length} en lugar de ${EXPECTED_COLUMNS})`,
    );
  }
  if (fields.length > EXPECTED_COLUMNS) {
    // Una coma sin entrecomillar parte la descripción: se une el exceso.
    const extra = fields.length - EXPECTED_COLUMNS;
    const pieces = fields.slice(1, 2 + extra);
    changes.push({
      field: 'UpcDescription',
      from: pieces.join(' | '),
      to: pieces.join(','),
    });
    fields = [fields[0], pieces.join(','), ...fields.slice(2 + extra)];
  }

  const names = EXPECTED_HEADER;
  const read = (index: number): string => {
    const original = fields[index];
    const trimmed = original.trim();
    if (trimmed !== original && index !== 1) {
      changes.push({ field: names[index], from: original, to: trimmed });
    }
    return trimmed;
  };

  const description = fields[1].trim();
  const upc = read(2);
  const rawCategory = read(3);
  const rawSubcategory = read(4);
  const rawDateAdded = read(5);
  const rawUpdatedDate = read(6);
  const addedBy = read(7);
  const modifiedBy = read(8);

  if (upc === '') return reject(record, 'UpcCode vacío');
  if (rawCategory === '') return reject(record, 'CategoryCode vacío');
  if (rawSubcategory === '') return reject(record, 'SubCategoryCode vacío');
  if (addedBy === '') return reject(record, 'AddedBy vacío');
  if (modifiedBy === '') return reject(record, 'ModifiedBy vacío');

  const upcProblem = upcRejection(upc);
  if (upcProblem) return reject(record, upcProblem);

  const dateAdded = parseDate(rawDateAdded);
  if (!dateAdded) return reject(record, 'DateAdded inválida');
  const updatedDate = parseDate(rawUpdatedDate);
  if (!updatedDate) return reject(record, 'UpdatedDate inválida');
  if (dateAdded.normalized) {
    changes.push({
      field: 'DateAdded',
      from: rawDateAdded,
      to: isoWithoutMillis(dateAdded.date),
    });
  }
  if (updatedDate.normalized) {
    changes.push({
      field: 'UpdatedDate',
      from: rawUpdatedDate,
      to: isoWithoutMillis(updatedDate.date),
    });
  }

  // Los códigos no distinguen mayúsculas de minúsculas: se guardan en mayúsculas.
  const categoryCode = rawCategory.toUpperCase();
  const subCategoryCode = rawSubcategory.toUpperCase();
  if (categoryCode !== rawCategory) {
    changes.push({
      field: 'CategoryCode',
      from: rawCategory,
      to: categoryCode,
    });
  }
  if (subCategoryCode !== rawSubcategory) {
    changes.push({
      field: 'SubCategoryCode',
      from: rawSubcategory,
      to: subCategoryCode,
    });
  }

  return {
    line: record.line,
    rawLine: record.raw,
    changes,
    product: {
      upcCode: upc,
      upcDescription: description === '' ? null : description,
      categoryCode,
      subCategoryCode,
      dateAdded: dateAdded.date,
      updatedDate: updatedDate.date,
      addedBy,
      modifiedBy,
    },
  };
}

/** Categoría con más filas por cada subcategoría; en un empate, la primera. */
function dominantCategories(candidates: Candidate[]): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const { product } of candidates) {
    const byCategory =
      counts.get(product.subCategoryCode) ?? new Map<string, number>();
    byCategory.set(
      product.categoryCode,
      (byCategory.get(product.categoryCode) ?? 0) + 1,
    );
    counts.set(product.subCategoryCode, byCategory);
  }

  const dominant = new Map<string, string>();
  for (const [subcategory, byCategory] of counts) {
    let best = '';
    let bestCount = 0;
    for (const [category, count] of byCategory) {
      if (count > bestCount) {
        best = category;
        bestCount = count;
      }
    }
    dominant.set(subcategory, best);
  }
  return dominant;
}

function signatureOf(product: ParsedProduct): string {
  return JSON.stringify([
    product.upcDescription,
    product.categoryCode,
    product.subCategoryCode,
    product.dateAdded.toISOString(),
    product.updatedDate.toISOString(),
    product.addedBy,
    product.modifiedBy,
  ]);
}

/**
 * Clasifica cada fila de datos del CSV como válida, normalizada o rechazada,
 * en el mismo orden del archivo. Nada se descarta en silencio: cada fila
 * rechazada conserva su línea original y su motivo.
 */
export function classifyCsv(text: string): ClassifiedRow[] {
  const [header, ...records] = parseCsv(text);
  const headerNames = header?.fields.map((f) => f.trim());
  if (
    !headerNames ||
    headerNames.length !== EXPECTED_COLUMNS ||
    headerNames.some(
      (n, i) => n.toLowerCase() !== EXPECTED_HEADER[i].toLowerCase(),
    )
  ) {
    throw new Error(
      `El encabezado del CSV no es el esperado: ${EXPECTED_HEADER.join(',')}`,
    );
  }

  const parsed = records.map(parseRecord);
  const candidates = parsed.filter((p): p is Candidate => !isRejected(p));
  const dominant = dominantCategories(candidates);

  // Un Map por UpcCode: detecta el repetido en O(1) y recuerda dónde apareció.
  const seen = new Map<string, { line: number; signature: string }>();

  return parsed.map((row): ClassifiedRow => {
    if (isRejected(row)) {
      return row;
    }
    const { line, rawLine, product, changes } = row;
    const rejection = (reason: string): RejectedRow => ({
      kind: 'rejected',
      line,
      rawLine,
      reason,
    });

    const owner = dominant.get(product.subCategoryCode);
    if (owner !== undefined && owner !== product.categoryCode) {
      return rejection(
        `La subcategoría ${product.subCategoryCode} pertenece a la categoría ${owner}, no a ${product.categoryCode}`,
      );
    }

    const first = seen.get(product.upcCode);
    if (first) {
      return rejection(
        first.signature === signatureOf(product)
          ? `Duplicado exacto de la línea ${first.line}`
          : `UpcCode repetido (ya cargado en la línea ${first.line})`,
      );
    }
    seen.set(product.upcCode, { line, signature: signatureOf(product) });

    return changes.length === 0
      ? { kind: 'valid', line, product }
      : { kind: 'normalized', line, product, changes };
  });
}
