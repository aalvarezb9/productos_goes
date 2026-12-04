import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, TransformFnParams } from 'class-transformer';
import { formatUpc } from '../../common/utils/format-upc';
import { formatUtcDate } from '../../common/utils/format-utc-date';
import { Product } from '../../database/entities/product.entity';

/*
 * Las transformaciones leen el valor original con `obj`: `value` ya viene
 * convertido por el tipo de la propiedad (por ejemplo, una fecha pasaría a
 * texto con `String(date)` antes de llegar aquí).
 */
const source = ({ obj }: TransformFnParams): Product => obj as Product;

/** Producto tal como lo expone la API. Se obtiene con `plainToInstance(ProductDto, entity, TO_DTO_OPTIONS)`. */
export class ProductDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id!: number;

  @Expose()
  @Transform((params) => formatUpc(source(params).upcCode))
  @ApiProperty({
    example: '795106933306',
    description: 'UPC de 12 dígitos, con ceros a la izquierda si hacen falta',
  })
  upcCode!: string;

  @Expose()
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Bebida Energizante Sin Azúcar 473ml Pack 6',
  })
  upcDescription!: string | null;

  @Expose()
  @Transform((params) => source(params).subcategory.categoryCode)
  @ApiProperty({ example: 'BEB', description: 'Categoría del producto' })
  categoryCode!: string;

  @Expose()
  @Transform((params) => source(params).subcategory.code)
  @ApiProperty({ example: 'BEB-ENE', description: 'Subcategoría del producto' })
  subCategoryCode!: string;

  @Expose()
  @Transform((params) => formatUtcDate(source(params).dateAdded))
  @ApiProperty({
    example: '2026-01-15T14:30:00Z',
    description: 'UTC ISO 8601, sin milisegundos',
  })
  dateAdded!: string;

  @Expose()
  @Transform((params) => formatUtcDate(source(params).updatedDate))
  @ApiProperty({
    example: '2026-01-16T10:00:00Z',
    description: 'UTC ISO 8601, sin milisegundos',
  })
  updatedDate!: string;

  @Expose()
  @ApiProperty({ example: 'dhernandez' })
  addedBy!: string;

  @Expose()
  @ApiProperty({ example: 'kmartinez' })
  modifiedBy!: string;
}
