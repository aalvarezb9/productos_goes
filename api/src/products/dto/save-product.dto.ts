import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { parseUtcDate } from '../../common/utils/parse-utc-date';

const DATE_FORMAT_HINT =
  'debe estar en formato UTC ISO 8601 (YYYY-MM-DDTHH:mm:ssZ)';

/** `a` y `A` son el mismo código: se recorta y se pasa a mayúsculas. */
const normalizeCode = (value: unknown): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

const trim = (value: unknown): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Si no es una fecha UTC ISO válida se deja como está para que la validación la rechace. */
const toUtcDate = (value: unknown): unknown =>
  typeof value === 'string' ? (parseUtcDate(value) ?? value) : value;

/**
 * Cuerpo para crear (`POST`) y para editar (`PUT` / `PATCH`) un producto. Editar
 * es un reemplazo completo: los tres campos obligatorios también lo son al editar.
 */
export class SaveProductDto {
  @ApiPropertyOptional({
    description:
      'Token de la sesión. El Front lo envía aquí al crear y editar; también se acepta en Authorization. No se guarda.',
  })
  @IsOptional()
  @IsString()
  token?: string;

  @ApiProperty({
    example: '795106933306',
    description: '12 dígitos, como texto para no perder un cero inicial',
  })
  @Transform((params) => trim(params.value))
  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  @IsString({ message: 'upcCode debe ser un texto' })
  @Matches(/^\d{12}$/, { message: 'upcCode debe tener 12 dígitos numéricos' })
  upcCode!: string;

  @ApiProperty({
    example: 'BEB',
    maxLength: 50,
    description: 'No distingue mayúsculas de minúsculas',
  })
  @Transform((params) => normalizeCode(params.value))
  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  @IsString({ message: 'categoryCode debe ser un texto' })
  @MaxLength(50, { message: 'categoryCode no puede pasar de 50 caracteres' })
  categoryCode!: string;

  @ApiProperty({
    example: 'BEB-ENE',
    maxLength: 50,
    description:
      'Debe pertenecer a la categoría indicada. No distingue mayúsculas de minúsculas',
  })
  @Transform((params) => normalizeCode(params.value))
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  @IsString({ message: 'subCategoryCode debe ser un texto' })
  @MaxLength(50, {
    message: 'subCategoryCode no puede pasar de 50 caracteres',
  })
  subCategoryCode!: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 255,
    example: 'Bebida Energizante Sin Azúcar 473ml Pack 6',
  })
  @IsOptional()
  @IsString({ message: 'upcDescription debe ser un texto' })
  @MaxLength(255, {
    message: 'upcDescription no puede pasar de 255 caracteres',
  })
  upcDescription?: string | null;

  @ApiPropertyOptional({
    type: String,
    example: '2026-01-15T14:30:00Z',
    description: `UTC ISO 8601 sin milisegundos. Si no viene se usa la fecha actual (al editar se conserva la original)`,
  })
  @Transform((params) => toUtcDate(params.value))
  @IsOptional()
  @IsDate({ message: `dateAdded ${DATE_FORMAT_HINT}` })
  dateAdded?: Date;

  @ApiPropertyOptional({
    type: String,
    example: '2026-01-16T10:00:00Z',
    description:
      'UTC ISO 8601 sin milisegundos. Si no viene se usa la fecha actual',
  })
  @Transform((params) => toUtcDate(params.value))
  @IsOptional()
  @IsDate({ message: `updatedDate ${DATE_FORMAT_HINT}` })
  updatedDate?: Date;

  @ApiPropertyOptional({
    example: 'mrivera',
    maxLength: 100,
    description:
      'Si no viene se usa el usuario autenticado (al editar se conserva el original)',
  })
  @IsOptional()
  @IsString({ message: 'addedBy debe ser un texto' })
  @IsNotEmpty({ message: 'addedBy no puede estar vacío' })
  @MaxLength(100, { message: 'addedBy no puede pasar de 100 caracteres' })
  addedBy?: string;

  @ApiPropertyOptional({
    example: 'jlopez',
    maxLength: 100,
    description: 'Si no viene se usa el usuario autenticado',
  })
  @IsOptional()
  @IsString({ message: 'modifiedBy debe ser un texto' })
  @IsNotEmpty({ message: 'modifiedBy no puede estar vacío' })
  @MaxLength(100, { message: 'modifiedBy no puede pasar de 100 caracteres' })
  modifiedBy?: string;
}
