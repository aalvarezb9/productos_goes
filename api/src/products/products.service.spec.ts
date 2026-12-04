import { NotFoundException } from '@nestjs/common';
import { Product } from '../database/entities/product.entity';
import { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';

function product(overrides: Partial<Product> = {}): Product {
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

describe('ProductsService', () => {
  const findAll = jest.fn<Promise<Product[]>, []>();
  const findById = jest.fn<Promise<Product | null>, [number]>();
  const service = new ProductsService({
    findAll,
    findById,
  } as unknown as ProductsRepository);

  beforeEach(() => {
    findAll.mockReset();
    findById.mockReset();
  });

  describe('findAll', () => {
    it('devuelve cada producto con su clasificación y los campos del enunciado', async () => {
      findAll.mockResolvedValue([product()]);

      expect(await service.findAll()).toEqual([
        {
          id: 1,
          upcCode: '795106933306',
          upcDescription: 'Bebida Energizante',
          categoryCode: 'BEB',
          subCategoryCode: 'BEB-ENE',
          dateAdded: '2025-11-26T17:03:38Z',
          updatedDate: '2025-11-30T17:03:38Z',
          addedBy: 'dhernandez',
          modifiedBy: 'kmartinez',
        },
      ]);
    });

    it('las fechas salen en UTC ISO 8601 sin milisegundos', async () => {
      findAll.mockResolvedValue([
        product({ dateAdded: new Date('2026-01-15T14:30:00.987Z') }),
      ]);

      const [first] = await service.findAll();

      expect(first.dateAdded).toBe('2026-01-15T14:30:00Z');
    });

    it('el UPC sale con 12 dígitos aunque se guarde como número sin ceros iniciales', async () => {
      findAll.mockResolvedValue([product({ upcCode: '23456789012' })]);

      const [first] = await service.findAll();

      expect(first.upcCode).toBe('023456789012');
    });

    it('una descripción vacía sale como null', async () => {
      findAll.mockResolvedValue([product({ upcDescription: null })]);

      const [first] = await service.findAll();

      expect(first.upcDescription).toBeNull();
    });

    it('sin productos devuelve un arreglo vacío', async () => {
      findAll.mockResolvedValue([]);
      expect(await service.findAll()).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('devuelve el producto con el mismo formato que el listado', async () => {
      findById.mockResolvedValue(product({ id: 7 }));

      const result = await service.findOne(7);

      expect(findById).toHaveBeenCalledWith(7);
      expect(result).toMatchObject({
        id: 7,
        upcCode: '795106933306',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        dateAdded: '2025-11-26T17:03:38Z',
      });
    });

    it('si no existe responde 404 con un mensaje claro', async () => {
      findById.mockResolvedValue(null);

      const attempt = service.findOne(99);

      await expect(attempt).rejects.toThrow(NotFoundException);
      await expect(attempt).rejects.toThrow('El producto 99 no existe');
    });
  });
});
