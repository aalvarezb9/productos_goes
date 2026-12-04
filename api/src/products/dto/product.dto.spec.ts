import { plainToInstance } from 'class-transformer';
import { TO_DTO_OPTIONS } from '../../common/utils/to-dto-options';
import { Product } from '../../database/entities/product.entity';
import { ProductDto } from './product.dto';

function entity(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    upcCode: '795106933306',
    upcDescription: 'Bebida Energizante',
    subcategoryId: 10,
    subcategory: { id: 10, code: 'BEB-ENE', categoryCode: 'BEB' },
    dateAdded: new Date('2025-11-26T17:03:38.000Z'),
    updatedDate: new Date('2025-11-30T17:03:38.000Z'),
    addedBy: 'dhernandez',
    modifiedBy: 'kmartinez',
    ...overrides,
  } as Product;
}

const toDto = (product: Product): ProductDto =>
  plainToInstance(ProductDto, product, TO_DTO_OPTIONS);

describe('ProductDto (plainToInstance)', () => {
  it('produce una instancia de ProductDto con los campos del enunciado', () => {
    const dto = toDto(entity());

    expect(dto).toBeInstanceOf(ProductDto);
    expect(dto).toEqual({
      id: 1,
      upcCode: '795106933306',
      upcDescription: 'Bebida Energizante',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-ENE',
      dateAdded: '2025-11-26T17:03:38Z',
      updatedDate: '2025-11-30T17:03:38Z',
      addedBy: 'dhernandez',
      modifiedBy: 'kmartinez',
    });
  });

  it('excluye lo que no está declarado: la subcategoría anidada y sus ids internos', () => {
    const dto = toDto(entity());

    expect(Object.keys(dto).sort()).toEqual([
      'addedBy',
      'categoryCode',
      'dateAdded',
      'id',
      'modifiedBy',
      'subCategoryCode',
      'upcCode',
      'upcDescription',
      'updatedDate',
    ]);
  });

  it('las fechas salen como texto UTC ISO sin milisegundos, no como Date', () => {
    const dto = toDto(
      entity({ dateAdded: new Date('2026-01-15T14:30:00.987Z') }),
    );

    expect(typeof dto.dateAdded).toBe('string');
    expect(dto.dateAdded).toBe('2026-01-15T14:30:00Z');
  });

  it('el UPC se rellena con ceros a la izquierda hasta 12 dígitos', () => {
    expect(toDto(entity({ upcCode: '10433218194' })).upcCode).toBe(
      '010433218194',
    );
  });

  it('una descripción null se conserva como null', () => {
    expect(toDto(entity({ upcDescription: null })).upcDescription).toBeNull();
  });

  it('transforma un arreglo completo en un arreglo de instancias', () => {
    const dtos = plainToInstance(
      ProductDto,
      [entity({ id: 1 }), entity({ id: 2, upcCode: '23456789012' })],
      TO_DTO_OPTIONS,
    );

    expect(dtos).toHaveLength(2);
    expect(dtos.every((d) => d instanceof ProductDto)).toBe(true);
    expect(dtos.map((d) => d.upcCode)).toEqual([
      '795106933306',
      '023456789012',
    ]);
  });
});
