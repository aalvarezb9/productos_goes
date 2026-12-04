export interface CsvRecord {
  /** Línea física donde empieza el registro; el encabezado es la línea 1. */
  line: number;
  /** Texto original del registro, sin el salto de línea final. */
  raw: string;
  fields: string[];
}

const QUOTE = '"';
const COMMA = ',';
const LF = '\n';
const CR = '\r';

/**
 * Lee texto CSV: comas dentro de comillas, comillas escapadas (`""`), saltos
 * de línea dentro de comillas y finales de línea LF o CRLF. Una coma fuera de
 * comillas siempre separa columnas, de modo que una descripción con coma sin
 * entrecomillar produce una columna de más.
 */
export function parseCsv(text: string): CsvRecord[] {
  const records: CsvRecord[] = [];
  let fields: string[] = [];
  let field = '';
  let inQuotes = false;
  let fieldStarted = false;
  let line = 1;
  let recordLine = 1;
  let recordStart = 0;

  const endField = (): void => {
    fields.push(field);
    field = '';
    fieldStarted = false;
  };

  const endRecord = (end: number): void => {
    const raw = text.slice(recordStart, end);
    const isBlank = fields.length === 0 && field === '' && raw === '';
    if (!isBlank) {
      endField();
      records.push({ line: recordLine, raw, fields });
    }
    fields = [];
    field = '';
    fieldStarted = false;
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === QUOTE) {
        if (text[i + 1] === QUOTE) {
          field += QUOTE;
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (char === LF) {
          line++;
        }
        field += char;
      }
      continue;
    }

    if (char === QUOTE && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
    } else if (char === COMMA) {
      endField();
    } else if (char === LF || (char === CR && text[i + 1] === LF)) {
      endRecord(i);
      if (char === CR) {
        i++;
      }
      line++;
      recordLine = line;
      recordStart = i + 1;
    } else {
      field += char;
      fieldStarted = true;
    }
  }

  if (recordStart < text.length) {
    endRecord(text.length);
  }
  return records;
}
