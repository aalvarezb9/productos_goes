import { ApiProperty } from '@nestjs/swagger';

export class CategoryDto {
  @ApiProperty({
    example: 'BEB',
    description: 'Código de la categoría (en mayúsculas)',
  })
  code!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Nombre de la categoría; el CSV de origen no lo trae',
  })
  name!: string | null;
}
