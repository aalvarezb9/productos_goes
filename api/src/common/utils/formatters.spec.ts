import { formatUpc } from './format-upc';
import { formatUtcDate } from './format-utc-date';

describe('formatUtcDate', () => {
  it('devuelve UTC ISO 8601 sin milisegundos, como pide el enunciado', () => {
    expect(formatUtcDate(new Date('2026-01-15T14:30:00.000Z'))).toBe(
      '2026-01-15T14:30:00Z',
    );
  });

  it('descarta los milisegundos que tenga la fecha', () => {
    expect(formatUtcDate(new Date('2026-01-15T14:30:00.987Z'))).toBe(
      '2026-01-15T14:30:00Z',
    );
  });

  it('no depende de la zona horaria del servidor', () => {
    expect(formatUtcDate(new Date(Date.UTC(2026, 11, 31, 23, 59, 59)))).toBe(
      '2026-12-31T23:59:59Z',
    );
  });

  it('el resultado se puede volver a leer como la misma fecha', () => {
    const original = new Date('2026-03-15T10:00:00Z');
    expect(new Date(formatUtcDate(original)).getTime()).toBe(
      original.getTime(),
    );
  });
});

describe('formatUpc', () => {
  it('deja intacto un UPC de 12 dígitos', () => {
    expect(formatUpc('795106933306')).toBe('795106933306');
  });

  it('rellena con ceros a la izquierda hasta 12 dígitos', () => {
    expect(formatUpc('1234567890')).toBe('001234567890');
  });

  it('recupera el cero inicial que se pierde al guardarlo como número', () => {
    expect(formatUpc('23456789012')).toBe('023456789012');
  });
});
