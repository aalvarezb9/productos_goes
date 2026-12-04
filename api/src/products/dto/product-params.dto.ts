import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/** Máximo valor de una columna `integer` de PostgreSQL. */
const MAX_ID = 2_147_483_647;

export class ProductParamsDto {
  @ApiProperty({ example: 1, minimum: 1, maximum: MAX_ID })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  id!: number;
}
