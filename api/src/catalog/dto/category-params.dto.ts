import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CategoryParamsDto {
  @ApiProperty({
    example: 'BEB',
    maxLength: 50,
    description:
      'Código de la categoría; no distingue mayúsculas de minúsculas',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  categoryCode!: string;
}
