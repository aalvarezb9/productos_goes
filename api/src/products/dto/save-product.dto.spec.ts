import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SaveProductDto } from './save-product.dto';

const valid = {
  upcCode: '795106933306',
  categoryCode: 'BEB',
  subCategoryCode: 'BEB-ENE',
};

async function check(body: object): Promise<{
  dto: SaveProductDto;
  messages: string[];
}> {
  const dto = plainToInstance(SaveProductDto, body);
  const errors = await validate(dto);
  const messages = errors.flatMap((e) => Object.values(e.constraints ?? {}));
  return { dto, messages };
}

describe('SaveProductDto', () => {
  describe('campos obligatorios (HU-02.4)', () => {
    it('con los tres obligatorios es válido', async () => {
      expect((await check(valid)).messages).toEqual([]);
    });

    it.each(['upcCode', 'categoryCode', 'subCategoryCode'])(
      'sin %s indica qué campo es obligatorio',
      async (field) => {
        const body: Record<string, unknown> = { ...valid };
        delete body[field];

        const { messages } = await check(body);

        expect(messages).toContain(`${field} es obligatorio`);
      },
    );

    it.each(['upcCode', 'categoryCode', 'subCategoryCode'])(
      '%s vacío o en blanco también es obligatorio',
      async (field) => {
        const { messages } = await check({ ...valid, [field]: '   ' });
        expect(messages).toContain(`${field} es obligatorio`);
      },
    );

    it('sin ningún campo reporta los tres', async () => {
      const { messages } = await check({});
      expect(messages).toEqual(
        expect.arrayContaining([
          'upcCode es obligatorio',
          'categoryCode es obligatorio',
          'subCategoryCode es obligatorio',
        ]),
      );
    });
  });

  describe('upcCode', () => {
    it.each(['12345678901', '1234567890123', '12345678901a', '4.24E+11'])(
      'rechaza %s: deben ser 12 dígitos numéricos',
      async (upcCode) => {
        const { messages } = await check({ ...valid, upcCode });
        expect(messages).toContain('upcCode debe tener 12 dígitos numéricos');
      },
    );

    it('rechaza un número en lugar de un texto: se perdería el cero inicial', async () => {
      const { messages } = await check({ ...valid, upcCode: 795106933306 });
      expect(messages.length).toBeGreaterThan(0);
    });

    it('acepta un UPC con cero inicial', async () => {
      expect(
        (await check({ ...valid, upcCode: '010433218194' })).messages,
      ).toEqual([]);
    });
  });

  describe('normalización de códigos: a y A son lo mismo', () => {
    it('pasa categoryCode y subCategoryCode a mayúsculas y quita espacios', async () => {
      const { dto, messages } = await check({
        ...valid,
        categoryCode: ' beb ',
        subCategoryCode: 'beb-ene',
      });
      expect(messages).toEqual([]);
      expect(dto.categoryCode).toBe('BEB');
      expect(dto.subCategoryCode).toBe('BEB-ENE');
    });

    it('rechaza un código de más de 50 caracteres', async () => {
      const { messages } = await check({
        ...valid,
        categoryCode: 'A'.repeat(51),
      });
      expect(messages.join(' ')).toContain('categoryCode');
    });
  });

  describe('campos de auditoría (HU-02.7)', () => {
    it('son opcionales', async () => {
      const { dto, messages } = await check(valid);
      expect(messages).toEqual([]);
      expect(dto.dateAdded).toBeUndefined();
      expect(dto.addedBy).toBeUndefined();
    });

    it('convierte las fechas UTC ISO a Date', async () => {
      const { dto, messages } = await check({
        ...valid,
        dateAdded: '2026-01-15T14:30:00Z',
        updatedDate: '2026-01-16T10:00:00Z',
        addedBy: 'mrivera',
        modifiedBy: 'jlopez',
      });
      expect(messages).toEqual([]);
      expect(dto.dateAdded).toEqual(new Date('2026-01-15T14:30:00.000Z'));
      expect(dto.updatedDate).toEqual(new Date('2026-01-16T10:00:00.000Z'));
      expect(dto.addedBy).toBe('mrivera');
    });

    it.each([
      '2026-01-15T14:30:00.000Z',
      '15/01/2026 14:30',
      '2026-02-30T10:00:00Z',
      'ayer',
    ])(
      'rechaza la fecha %s con un mensaje que explica el formato',
      async (value) => {
        const { messages } = await check({ ...valid, dateAdded: value });
        expect(messages).toContain(
          'dateAdded debe estar en formato UTC ISO 8601 (YYYY-MM-DDTHH:mm:ssZ)',
        );
      },
    );

    it('rechaza un addedBy vacío', async () => {
      const { messages } = await check({ ...valid, addedBy: '' });
      expect(messages.join(' ')).toContain('addedBy');
    });
  });

  describe('otros campos', () => {
    it('declara token (opcional) para que no lo rechace la validación de campos desconocidos', async () => {
      const { dto, messages } = await check({ ...valid, token: 'abc.def.ghi' });
      expect(messages).toEqual([]);
      expect(dto.token).toBe('abc.def.ghi');
    });

    it('upcDescription es opcional y admite null', async () => {
      expect(
        (await check({ ...valid, upcDescription: null })).messages,
      ).toEqual([]);
      expect(
        (await check({ ...valid, upcDescription: 'Leche' })).messages,
      ).toEqual([]);
    });

    it('upcDescription no puede pasar de 255 caracteres', async () => {
      const { messages } = await check({
        ...valid,
        upcDescription: 'x'.repeat(256),
      });
      expect(messages.join(' ')).toContain('upcDescription');
    });
  });
});
