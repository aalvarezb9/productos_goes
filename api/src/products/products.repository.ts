import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, FindOptionsSelect, Repository } from 'typeorm';
import { Product } from '../database/entities/product.entity';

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
}
