import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import {
  RootEntity,
  WithAudit,
  WithId,
} from '../../common/entities/entity-mixins';
import { Subcategory } from './subcategory.entity';

@Entity('products')
export class Product extends WithAudit(WithId(RootEntity)) {
  /**
   * Número de 12 dígitos guardado como `BIGINT`. El driver lo devuelve como
   * texto, así no se pierde precisión; al exponerlo se rellena con ceros.
   */
  @Column({ name: 'upc_code', type: 'bigint', unique: true })
  upcCode!: string;

  @Column({
    name: 'upc_description',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  upcDescription!: string | null;

  @Index('idx_products_subcategory_id')
  @Column({ name: 'subcategory_id', type: 'int' })
  subcategoryId!: number;

  @ManyToOne(() => Subcategory, (subcategory) => subcategory.products, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'subcategory_id' })
  subcategory!: Subcategory;
}
