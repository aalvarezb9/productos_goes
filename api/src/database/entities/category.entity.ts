import { Check, Column, Entity, OneToMany } from 'typeorm';
import { RootEntity, WithCode } from '../../common/entities/entity-mixins';
import { Subcategory } from './subcategory.entity';

@Entity('categories')
@Check('chk_categories_code_upper', '"code" = upper("code")')
export class Category extends WithCode(RootEntity, { primary: true }) {
  @Column({ type: 'varchar', length: 100, nullable: true })
  name!: string | null;

  @OneToMany(() => Subcategory, (subcategory) => subcategory.category)
  subcategories!: Subcategory[];
}
