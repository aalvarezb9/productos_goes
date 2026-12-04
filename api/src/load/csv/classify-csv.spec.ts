import { readFileSync } from 'fs';
import { join } from 'path';
import {
  ClassifiedRow,
  LoadedRow,
  RejectedRow,
} from '../interfaces/classified-row.interface';
import { classifyCsv } from './classify-csv';

const csvPath = join(
  __dirname,
  '..',
  '..',
  '..',
  '..',
  'data',
  'productos.csv',
);
const rows = classifyCsv(readFileSync(csvPath, 'utf8'));

function isLoaded(row: ClassifiedRow): row is LoadedRow {
  return row.kind !== 'rejected';
}

function isRejected(row: ClassifiedRow): row is RejectedRow {
  return row.kind === 'rejected';
}

const loaded = rows.filter(isLoaded);
const rejected = rows.filter(isRejected);

function loadedAt(line: number): LoadedRow {
  const row = loaded.find((r) => r.line === line);
  if (!row) {
    throw new Error(`La línea ${line} no se cargó`);
  }
  return row;
}

function rejectedAt(line: number): RejectedRow {
  const row = rejected.find((r) => r.line === line);
  if (!row) {
    throw new Error(`La línea ${line} no se rechazó`);
  }
  return row;
}

describe('classifyCsv con data/productos.csv', () => {
  describe('totales', () => {
    it('clasifica las 120 filas de datos', () => {
      expect(rows).toHaveLength(120);
    });

    it('carga 111 y rechaza 9, de modo que 111 + 9 = 120', () => {
      expect(loaded).toHaveLength(111);
      expect(rejected).toHaveLength(9);
    });

    it('produce 5 categorías y 17 subcategorías distintas', () => {
      const categories = new Set(loaded.map((r) => r.product.categoryCode));
      const subcategories = new Set(
        loaded.map(
          (r) => `${r.product.categoryCode}|${r.product.subCategoryCode}`,
        ),
      );
      expect([...categories].sort()).toEqual([
        'BEB',
        'LAC',
        'LIM',
        'PAN',
        'SNK',
      ]);
      expect(subcategories.size).toBe(17);
    });

    it('no repite ningún UpcCode entre las filas cargadas', () => {
      const upcs = loaded.map((r) => r.product.upcCode);
      expect(new Set(upcs).size).toBe(upcs.length);
    });

    it('todos los UpcCode cargados tienen 12 dígitos', () => {
      expect(loaded.every((r) => /^\d{12}$/.test(r.product.upcCode))).toBe(
        true,
      );
    });
  });

  describe('filas rechazadas', () => {
    it('son exactamente las líneas 11, 17, 32, 39, 45, 81, 86, 91 y 101', () => {
      expect(rejected.map((r) => r.line)).toEqual([
        11, 17, 32, 39, 45, 81, 86, 91, 101,
      ]);
    });

    it('línea 101: el 30 de febrero no existe y no se puede corregir', () => {
      expect(rejectedAt(101).reason).toBe('DateAdded inválida');
    });

    it('línea 11: UpcCode repetido de la línea 10, que sí se carga', () => {
      expect(rejectedAt(11).reason).toBe(
        'UpcCode repetido (ya cargado en la línea 10)',
      );
      expect(loadedAt(10).product.upcCode).toBe('731135748917');
    });

    it('línea 17: duplicado exacto de la línea 3, que sí se carga', () => {
      expect(rejectedAt(17).reason).toBe('Duplicado exacto de la línea 3');
      expect(loadedAt(3).product.upcCode).toBe('778100434956');
    });

    it('línea 32: UpcCode de 11 dígitos', () => {
      expect(rejectedAt(32).reason).toBe(
        'UpcCode de 11 dígitos (se esperan 12)',
      );
    });

    it('línea 39: UpcCode en notación científica', () => {
      expect(rejectedAt(39).reason).toBe('UpcCode en notación científica');
    });

    it('línea 45: UpcCode con la letra O', () => {
      expect(rejectedAt(45).reason).toBe('UpcCode no numérico');
    });

    it('línea 81: LAC-LEC bajo BEB, cuando pertenece a LAC', () => {
      expect(rejectedAt(81).reason).toBe(
        'La subcategoría LAC-LEC pertenece a la categoría LAC, no a BEB',
      );
    });

    it('línea 86: CategoryCode vacío', () => {
      expect(rejectedAt(86).reason).toBe('CategoryCode vacío');
    });

    it('línea 91: SubCategoryCode vacío', () => {
      expect(rejectedAt(91).reason).toBe('SubCategoryCode vacío');
    });

    it('conserva la línea original para auditarla', () => {
      expect(rejectedAt(32).rawLine).toBe(
        '103,Agua Mineral 1.5L Pack 6,10433218194,BEB,BEB-AGU,2026-03-10T15:20:00Z,2026-04-02T18:45:00Z,mrivera,mrivera',
      );
    });
  });

  describe('filas normalizadas', () => {
    it('son exactamente las líneas 54, 62, 106 y 116', () => {
      const normalized = loaded.filter((r) => r.kind === 'normalized');
      expect(normalized.map((r) => r.line)).toEqual([54, 62, 106, 116]);
    });

    it('línea 54: UpcCode con espacios se carga con trim', () => {
      const row = loadedAt(54);
      expect(row.product.upcCode).toBe('863794026546');
      expect(row.kind === 'normalized' && row.changes).toEqual([
        { field: 'UpcCode', from: ' 863794026546 ', to: '863794026546' },
      ]);
    });

    it('línea 62: lac y lac-yog pasan a mayúsculas', () => {
      const row = loadedAt(62);
      expect(row.product.categoryCode).toBe('LAC');
      expect(row.product.subCategoryCode).toBe('LAC-YOG');
      expect(row.kind === 'normalized' && row.changes).toEqual([
        { field: 'CategoryCode', from: 'lac', to: 'LAC' },
        { field: 'SubCategoryCode', from: 'lac-yog', to: 'LAC-YOG' },
      ]);
    });

    it('línea 106: la fecha dd/MM/yyyy HH:mm se convierte a UTC', () => {
      const row = loadedAt(106);
      expect(row.product.dateAdded.toISOString()).toBe(
        '2026-03-15T10:00:00.000Z',
      );
      expect(row.kind === 'normalized' && row.changes).toEqual([
        {
          field: 'DateAdded',
          from: '15/03/2026 10:00',
          to: '2026-03-15T10:00:00Z',
        },
      ]);
    });

    it('línea 116: la columna sobrante se une a la descripción', () => {
      const row = loadedAt(116);
      expect(row.product.upcDescription).toBe(
        'Cereal Maíz Azucarado 500g, Pack 2',
      );
      expect(row.product.upcCode).toBe('930103105183');
      expect(row.product.categoryCode).toBe('SNK');
      expect(row.product.subCategoryCode).toBe('SNK-GAL');
      expect(row.kind === 'normalized' && row.changes).toHaveLength(1);
    });
  });

  describe('filas válidas sin cambios', () => {
    it('línea 67: la coma entre comillas no parte la fila', () => {
      const row = loadedAt(67);
      expect(row.kind).toBe('valid');
      expect(row.product.upcDescription).toBe(
        'Galletas de Avena, Pasas y Miel 300g',
      );
    });

    it('línea 76: la descripción vacía se carga como null', () => {
      const row = loadedAt(76);
      expect(row.kind).toBe('valid');
      expect(row.product.upcDescription).toBeNull();
    });

    it('un UpcCode con cero inicial se conserva como texto de 12 dígitos', () => {
      const withLeadingZero = loaded.filter((r) =>
        r.product.upcCode.startsWith('0'),
      );
      expect(withLeadingZero.length).toBeGreaterThan(0);
      expect(
        withLeadingZero.every((r) => r.product.upcCode.length === 12),
      ).toBe(true);
    });

    it('las fechas ISO se interpretan en UTC', () => {
      const row = loadedAt(2);
      expect(row.product.dateAdded.toISOString()).toBe(
        '2025-11-26T17:03:38.000Z',
      );
    });
  });
});

describe('classifyCsv con casos mínimos', () => {
  const header =
    'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';
  const ok = '2026-01-15T14:30:00Z,2026-01-16T10:00:00Z,ana,ana';

  it('rechaza un encabezado inesperado', () => {
    expect(() => classifyCsv('a,b,c\n1,2,3')).toThrow('encabezado');
  });

  it('rechaza una fila con menos columnas de las esperadas', () => {
    const [row] = classifyCsv(`${header}\n1,Leche,123456789012,LAC`);
    expect(row).toMatchObject({
      kind: 'rejected',
      reason: 'Número de columnas inválido (4 en lugar de 9)',
    });
  });

  it('rechaza una fecha imposible', () => {
    const [row] = classifyCsv(
      `${header}\n1,Leche,123456789012,LAC,LAC-LEC,31/02/2026 10:00,2026-01-16T10:00:00Z,ana,ana`,
    );
    expect(row).toMatchObject({
      kind: 'rejected',
      reason: 'DateAdded inválida',
    });
  });

  it('rechaza un AddedBy vacío', () => {
    const [row] = classifyCsv(
      `${header}\n1,Leche,123456789012,LAC,LAC-LEC,2026-01-15T14:30:00Z,2026-01-16T10:00:00Z,,ana`,
    );
    expect(row).toMatchObject({ kind: 'rejected', reason: 'AddedBy vacío' });
  });

  it('si la primera fila de un UPC se rechaza, la segunda sí se carga', () => {
    const result = classifyCsv(
      [
        header,
        `1,Leche,123456789012,,LAC-LEC,${ok}`,
        `2,Leche,123456789012,LAC,LAC-LEC,${ok}`,
      ].join('\n'),
    );
    expect(result.map((r) => r.kind)).toEqual(['rejected', 'valid']);
  });

  it('una subcategoría con empate de categorías conserva la primera que aparece', () => {
    const result = classifyCsv(
      [
        header,
        `1,A,111111111111,AAA,COMUN,${ok}`,
        `2,B,222222222222,BBB,COMUN,${ok}`,
      ].join('\n'),
    );
    expect(result.map((r) => r.kind)).toEqual(['valid', 'rejected']);
  });
});
