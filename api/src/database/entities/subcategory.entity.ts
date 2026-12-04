import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  Unique,
} from 'typeorm';
import {
  RootEntity,
  WithCode,
  WithId,
} from '../../common/entities/entity-mixins';
import { Category } from './category.entity';
import { Product } from './product.entity';

/**
 * El código se identifica junto con su categoría: `UNIQUE(category_code, code)`.
 * Ese índice compuesto también sirve como índice de la llave foránea
 * `category_code`, porque es su columna inicial.
 */
@Entity('subcategories')
@Unique('uq_subcategories_category_code', ['categoryCode', 'code'])
@Check('chk_subcategories_code_upper', '"code" = upper("code")')
export class Subcategory extends WithCode(WithId(RootEntity)) {
  @Column({ name: 'category_code', type: 'varchar', length: 50 })
  categoryCode!: string;

  @ManyToOne(() => Category, (category) => category.subcategories, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'category_code', referencedColumnName: 'code' })
  category!: Category;

  @OneToMany(() => Product, (product) => product.subcategory)
  products!: Product[];
}
