import { Injectable, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { TO_DTO_OPTIONS } from '../common/utils/to-dto-options';
import { CatalogRepository } from './catalog.repository';
import { CategoryDto } from './dto/category.dto';
import { SubcategoryDto } from './dto/subcategory.dto';

@Injectable()
export class CatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

  async listCategories(): Promise<CategoryDto[]> {
    const categories = await this.catalog.findAllCategories();
    return plainToInstance(CategoryDto, categories, TO_DTO_OPTIONS);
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
    return plainToInstance(SubcategoryDto, subcategories, TO_DTO_OPTIONS);
  }
}
