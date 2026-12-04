import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../database/entities/category.entity';
import { Subcategory } from '../database/entities/subcategory.entity';

@Injectable()
export class CatalogRepository {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Subcategory)
    private readonly subcategories: Repository<Subcategory>,
  ) {}

  findAllCategories(): Promise<Category[]> {
    return this.categories.find({
      select: { code: true, name: true },
      order: { code: 'ASC' },
    });
  }

  /** Usa el índice UNIQUE(category_code, code): no recorre la tabla. */
  findSubcategoriesByCategory(categoryCode: string): Promise<Subcategory[]> {
    return this.subcategories.find({
      select: { code: true, categoryCode: true },
      where: { categoryCode },
      order: { code: 'ASC' },
    });
  }

  /** Búsqueda por la llave primaria. */
  categoryExists(code: string): Promise<boolean> {
    return this.categories.existsBy({ code });
  }
}
