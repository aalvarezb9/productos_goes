import { parseCsv } from './parse-csv';

describe('parseCsv', () => {
  it('separa las columnas por coma y numera las líneas desde 1', () => {
    const records = parseCsv('a,b,c\n1,2,3\n');
    expect(records).toEqual([
      { line: 1, raw: 'a,b,c', fields: ['a', 'b', 'c'] },
      { line: 2, raw: '1,2,3', fields: ['1', '2', '3'] },
    ]);
  });

  it('respeta las comas dentro de comillas', () => {
    const [record] = parseCsv('1,"Galletas de Avena, Pasas y Miel 300g",3');
    expect(record.fields).toEqual([
      '1',
      'Galletas de Avena, Pasas y Miel 300g',
      '3',
    ]);
    expect(record.raw).toBe('1,"Galletas de Avena, Pasas y Miel 300g",3');
  });

  it('interpreta las comillas dobles escapadas', () => {
    const [record] = parseCsv('1,"Dijo ""hola""",3');
    expect(record.fields[1]).toBe('Dijo "hola"');
  });

  it('acepta saltos de línea dentro de comillas y mantiene la numeración', () => {
    const records = parseCsv('a,b\n1,"x\ny"\n2,z\n');
    expect(records.map((r) => r.line)).toEqual([1, 2, 4]);
    expect(records[1].fields[1]).toBe('x\ny');
  });

  it('acepta finales de línea CRLF', () => {
    const records = parseCsv('a,b\r\n1,2\r\n');
    expect(records.map((r) => r.fields)).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
    expect(records[1].raw).toBe('1,2');
  });

  it('no genera un registro vacío por el salto de línea final', () => {
    expect(parseCsv('a,b\n1,2\n')).toHaveLength(2);
    expect(parseCsv('a,b\n1,2')).toHaveLength(2);
  });

  it('conserva los campos vacíos', () => {
    const [record] = parseCsv('1,,3,');
    expect(record.fields).toEqual(['1', '', '3', '']);
  });

  it('una coma sin comillas produce una columna de más', () => {
    const [record] = parseCsv('118,Cereal 500g, Pack 2,930103105183');
    expect(record.fields).toEqual([
      '118',
      'Cereal 500g',
      ' Pack 2',
      '930103105183',
    ]);
  });
});
