import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, FindOptionsSelect, Repository } from 'typeorm';
import { Product } from '../database/entities/product.entity';
import { Subcategory } from '../database/entities/subcategory.entity';
import { ProductValues } from './interfaces/product-values.interface';

/** Solo las columnas que expone la API, con la subcategoría en el mismo JOIN. */
const select: FindOptionsSelect<Product> = {
  id: true,
  upcCode: true,
  upcDescription: true,
  dateAdded: true,
  updatedDate: true,
  addedBy: true,
  modifiedBy: true,
  subcategory: { code: true, categoryCode: true },
};
const relations: FindOptionsRelations<Product> = { subcategory: true };

@Injectable()
export class ProductsRepository {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Subcategory)
    private readonly subcategories: Repository<Subcategory>,
  ) {}

  /** Una sola consulta con JOIN: sin una consulta por producto (N+1). */
  findAll(): Promise<Product[]> {
    return this.products.find({ select, relations, order: { id: 'ASC' } });
  }

  /**
   * Búsqueda por la llave primaria con el JOIN en una sola consulta. Se usa el
   * constructor de consultas porque `findOne` con relaciones ejecuta primero
   * una consulta de ids y después la consulta completa (dos viajes a la base).
   */
  findById(id: number): Promise<Product | null> {
    return this.products
      .createQueryBuilder('product')
      .innerJoin('product.subcategory', 'subcategory')
      .select([
        'product.id',
        'product.upcCode',
        'product.upcDescription',
        'product.dateAdded',
        'product.updatedDate',
        'product.addedBy',
        'product.modifiedBy',
        'subcategory.code',
        'subcategory.categoryCode',
      ])
      .where('product.id = :id', { id })
      .getOne();
  }

  /**
   * Resuelve la subcategoría por la pareja (categoría, subcategoría) con el
   * índice `UNIQUE(category_code, code)`: si no existe, o no pertenece a esa
   * categoría, devuelve `null`.
   */
  async findSubcategoryId(
    categoryCode: string,
    subCategoryCode: string,
  ): Promise<number | null> {
    const subcategory = await this.subcategories.findOne({
      select: { id: true },
      where: { categoryCode, code: subCategoryCode },
    });
    return subcategory?.id ?? null;
  }

  /** Inserta y devuelve el id. La unicidad del UPC la decide el índice `UNIQUE`. */
  async insert(values: ProductValues): Promise<number> {
    const result = await this.products.insert(values);
    return (result.identifiers[0] as { id: number }).id;
  }

  /** Reemplaza los valores del producto; también sujeto al índice `UNIQUE`. */
  async update(id: number, values: ProductValues): Promise<void> {
    await this.products.update({ id }, values);
  }

  /**
   * Borrado físico por la llave primaria, en una sola operación. Devuelve
   * `false` si no había ningún producto con ese id.
   */
  async deleteById(id: number): Promise<boolean> {
    const result = await this.products.delete({ id });
    return (result.affected ?? 0) > 0;
  }
}
