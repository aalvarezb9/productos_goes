import { ApiProperty } from '@nestjs/swagger';

/** Envoltura de una respuesta exitosa. `data` se describe en cada endpoint. */
export class ApiResponseDto {
  @ApiProperty({ example: 200, description: 'Código HTTP de la respuesta' })
  status!: number;
}

/** Envoltura de una respuesta de error. */
export class ApiErrorResponseDto {
  @ApiProperty({ example: 404, description: 'Código HTTP del error' })
  status!: number;

  @ApiProperty({ type: Object, nullable: true, example: null })
  data!: null;

  @ApiProperty({ example: 'El producto no existe' })
  message!: string;

  @ApiProperty({
    required: false,
    description: 'Detalle técnico, solo en errores inesperados (500)',
  })
  detail?: string;
}
