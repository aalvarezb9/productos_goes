import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class CategoryDto {
  @Expose()
  @ApiProperty({
    example: 'BEB',
    description: 'Código de la categoría (en mayúsculas)',
  })
  code!: string;

  @Expose()
  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Nombre de la categoría; el CSV de origen no lo trae',
  })
  name!: string | null;
}
