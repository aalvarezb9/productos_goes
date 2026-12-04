import { buildUtcDate, parseUtcDate } from './parse-utc-date';

describe('parseUtcDate', () => {
  it('lee una fecha UTC ISO 8601 sin milisegundos', () => {
    expect(parseUtcDate('2026-01-15T14:30:00Z')?.toISOString()).toBe(
      '2026-01-15T14:30:00.000Z',
    );
  });

  it('acepta el 29 de febrero de un año bisiesto', () => {
    expect(parseUtcDate('2028-02-29T00:00:00Z')).not.toBeNull();
  });

  it.each([
    ['con milisegundos', '2026-01-15T14:30:00.000Z'],
    ['sin la Z final', '2026-01-15T14:30:00'],
    ['con un desfase horario', '2026-01-15T14:30:00+00:00'],
    ['con un espacio en lugar de la T', '2026-01-15 14:30:00Z'],
    ['en otro formato', '15/01/2026 14:30'],
    ['vacía', ''],
  ])('rechaza una fecha %s', (_, value) => {
    expect(parseUtcDate(value)).toBeNull();
  });

  it.each([
    ['30 de febrero', '2026-02-30T10:00:00Z'],
    ['29 de febrero sin año bisiesto', '2027-02-29T10:00:00Z'],
    ['mes 13', '2026-13-01T10:00:00Z'],
    ['hora 24', '2026-01-01T24:00:00Z'],
    ['minuto 60', '2026-01-01T10:60:00Z'],
    ['31 de abril', '2026-04-31T10:00:00Z'],
  ])('rechaza una fecha imposible: %s', (_, value) => {
    expect(parseUtcDate(value)).toBeNull();
  });
});

describe('buildUtcDate', () => {
  it('construye la fecha a partir de sus componentes', () => {
    expect(buildUtcDate([2026, 3, 15, 10, 0])?.toISOString()).toBe(
      '2026-03-15T10:00:00.000Z',
    );
  });

  it('devuelve null si algún componente se desborda', () => {
    expect(buildUtcDate([2026, 2, 30, 10, 0])).toBeNull();
  });
});
