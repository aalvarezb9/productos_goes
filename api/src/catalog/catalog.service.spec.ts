import { NotFoundException } from '@nestjs/common';
import { Category } from '../database/entities/category.entity';
import { Subcategory } from '../database/entities/subcategory.entity';
import { CatalogRepository } from './catalog.repository';
import { CatalogService } from './catalog.service';

const category = (code: string, name: string | null = null): Category =>
  ({ code, name }) as Category;

const subcategory = (code: string, categoryCode: string): Subcategory =>
  ({ id: 1, code, categoryCode }) as Subcategory;

describe('CatalogService', () => {
  const findAllCategories = jest.fn<Promise<Category[]>, []>();
  const findSubcategoriesByCategory = jest.fn<
    Promise<Subcategory[]>,
    [string]
  >();
  const categoryExists = jest.fn<Promise<boolean>, [string]>();
  const service = new CatalogService({
    findAllCategories,
    findSubcategoriesByCategory,
    categoryExists,
  } as unknown as CatalogRepository);

  beforeEach(() => {
    findAllCategories.mockReset();
    findSubcategoriesByCategory.mockReset();
    categoryExists.mockReset();
  });

  describe('listCategories', () => {
    it('devuelve solo code y name de cada categoría', async () => {
      findAllCategories.mockResolvedValue([
        category('BEB'),
        category('LAC', 'Lácteos'),
      ]);

      expect(await service.listCategories()).toEqual([
        { code: 'BEB', name: null },
        { code: 'LAC', name: 'Lácteos' },
      ]);
    });

    it('sin categorías devuelve un arreglo vacío', async () => {
      findAllCategories.mockResolvedValue([]);
      expect(await service.listCategories()).toEqual([]);
    });
  });

  describe('listSubcategories', () => {
    it('devuelve code y categoryCode de cada subcategoría', async () => {
      findSubcategoriesByCategory.mockResolvedValue([
        subcategory('LAC-LEC', 'LAC'),
        subcategory('LAC-YOG', 'LAC'),
      ]);

      expect(await service.listSubcategories('LAC')).toEqual([
        { code: 'LAC-LEC', categoryCode: 'LAC' },
        { code: 'LAC-YOG', categoryCode: 'LAC' },
      ]);
    });

    it('normaliza el código a mayúsculas y sin espacios: a y A son lo mismo', async () => {
      findSubcategoriesByCategory.mockResolvedValue([
        subcategory('LAC-LEC', 'LAC'),
      ]);

      await service.listSubcategories('  lac ');

      expect(findSubcategoriesByCategory).toHaveBeenCalledWith('LAC');
    });

    it('si hay subcategorías no consulta si la categoría existe: una sola consulta', async () => {
      findSubcategoriesByCategory.mockResolvedValue([
        subcategory('LAC-LEC', 'LAC'),
      ]);

      await service.listSubcategories('LAC');

      expect(categoryExists).not.toHaveBeenCalled();
    });

    it('una categoría que existe pero no tiene subcategorías devuelve []', async () => {
      findSubcategoriesByCategory.mockResolvedValue([]);
      categoryExists.mockResolvedValue(true);

      expect(await service.listSubcategories('VACIA')).toEqual([]);
    });

    it('una categoría que no existe responde 404 con un mensaje claro', async () => {
      findSubcategoriesByCategory.mockResolvedValue([]);
      categoryExists.mockResolvedValue(false);

      const attempt = service.listSubcategories('xxx');

      await expect(attempt).rejects.toThrow(NotFoundException);
      await expect(attempt).rejects.toThrow('La categoría XXX no existe');
    });
  });
});
