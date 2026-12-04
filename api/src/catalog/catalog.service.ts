import { Injectable, NotFoundException } from '@nestjs/common';
import { CatalogRepository } from './catalog.repository';
import { CategoryDto } from './dto/category.dto';
import { SubcategoryDto } from './dto/subcategory.dto';

@Injectable()
export class CatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

  async listCategories(): Promise<CategoryDto[]> {
    const categories = await this.catalog.findAllCategories();
    return categories.map(({ code, name }) => ({ code, name }));
  }

  /**
   * Los códigos no distinguen mayúsculas de minúsculas, así que se normalizan
   * antes de buscar. Lo normal es una sola consulta: solo si no hay
   * subcategorías se comprueba si la categoría existe, para distinguir una
   * categoría vacía (`[]`) de una inexistente (404).
   */
  async listSubcategories(categoryCode: string): Promise<SubcategoryDto[]> {
    const code = categoryCode.trim().toUpperCase();
    const subcategories = await this.catalog.findSubcategoriesByCategory(code);

    if (
      subcategories.length === 0 &&
      !(await this.catalog.categoryExists(code))
    ) {
      throw new NotFoundException(`La categoría ${code} no existe`);
    }
    return subcategories.map((s) => ({
      code: s.code,
      categoryCode: s.categoryCode,
    }));
  }
}
