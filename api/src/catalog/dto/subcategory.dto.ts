import { ApiProperty } from '@nestjs/swagger';

export class SubcategoryDto {
  @ApiProperty({ example: 'BEB-ENE', description: 'Código de la subcategoría' })
  code!: string;

  @ApiProperty({ example: 'BEB', description: 'Categoría a la que pertenece' })
  categoryCode!: string;
}
