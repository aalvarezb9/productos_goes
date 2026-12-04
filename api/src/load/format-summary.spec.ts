import { formatSummary } from './format-summary';
import { LoadSummary } from './interfaces/load-summary.interface';

const summary: LoadSummary = {
  totalRows: 120,
  categories: { created: 5, existing: 0 },
  subcategories: { created: 17, existing: 0 },
  products: { created: 111, existing: 0 },
  rejects: { created: 9, existing: 0 },
  users: { created: 2, existing: 0 },
  normalized: [
    {
      line: 54,
      changes: [
        { field: 'UpcCode', from: ' 863794026546 ', to: '863794026546' },
      ],
    },
  ],
  rejected: [
    {
      line: 32,
      reason: 'UpcCode de 11 dígitos (se esperan 12)',
      rawLine: '103,Agua,10433218194,BEB,BEB-AGU',
    },
  ],
};

describe('formatSummary', () => {
  const text = formatSummary(summary);
  const lines = text.split('\n');

  it('indica el total de filas del CSV', () => {
    expect(lines[0]).toBe('Carga inicial finalizada: 120 filas en el CSV');
  });

  it('muestra por cada tabla cuántos registros se crearon y cuántos ya existían', () => {
    expect(text).toContain('Categorías:    5 creadas, 0 ya existían');
    expect(text).toContain('Subcategorías: 17 creadas, 0 ya existían');
    expect(text).toContain('Productos:     111 creados, 0 ya existían');
    expect(text).toContain('Rechazadas:    9 registradas, 0 ya existían');
    expect(text).toContain('Usuarios:      2 creados, 0 ya existían');
  });

  it('detalla cada fila normalizada con el valor original y el nuevo', () => {
    expect(text).toContain('Filas normalizadas (1):');
    expect(text).toContain(
      'línea 54: UpcCode " 863794026546 " -> "863794026546"',
    );
  });

  it('detalla cada fila rechazada con su línea, su motivo y su texto original', () => {
    expect(text).toContain('Filas rechazadas (1):');
    expect(text).toContain('línea 32: UpcCode de 11 dígitos (se esperan 12)');
    expect(text).toContain('103,Agua,10433218194,BEB,BEB-AGU');
  });

  it('en una segunda carga indica que todo ya existía', () => {
    const again = formatSummary({
      ...summary,
      categories: { created: 0, existing: 5 },
      products: { created: 0, existing: 111 },
    });
    expect(again).toContain('Categorías:    0 creadas, 5 ya existían');
    expect(again).toContain('Productos:     0 creados, 111 ya existían');
  });

  it('omite las secciones de detalle cuando no hay filas', () => {
    const clean = formatSummary({ ...summary, normalized: [], rejected: [] });
    expect(clean).not.toContain('Filas normalizadas');
    expect(clean).not.toContain('Filas rechazadas');
  });
});
