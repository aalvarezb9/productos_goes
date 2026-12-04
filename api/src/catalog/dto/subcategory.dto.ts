import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class SubcategoryDto {
  @Expose()
  @ApiProperty({ example: 'BEB-ENE', description: 'Código de la subcategoría' })
  code!: string;

  @Expose()
  @ApiProperty({ example: 'BEB', description: 'Categoría a la que pertenece' })
  categoryCode!: string;
}
