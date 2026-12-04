import { ApiProperty } from '@nestjs/swagger';
import { Normalization } from '../interfaces/classified-row.interface';
import {
  LoadCounts,
  LoadSummary,
  NormalizedSummary,
  RejectedSummary,
} from '../interfaces/load-summary.interface';

export class LoadCountsDto implements LoadCounts {
  @ApiProperty({ example: 111, description: 'Registros creados en esta carga' })
  created!: number;

  @ApiProperty({
    example: 0,
    description: 'Registros que ya existían y se ignoraron (clave única)',
  })
  existing!: number;
}

export class NormalizationDto implements Normalization {
  @ApiProperty({ example: 'UpcCode' })
  field!: string;

  @ApiProperty({ example: ' 863794026546 ' })
  from!: string;

  @ApiProperty({ example: '863794026546' })
  to!: string;
}

export class NormalizedSummaryDto implements NormalizedSummary {
  @ApiProperty({
    example: 54,
    description: 'Línea del CSV (el encabezado es la 1)',
  })
  line!: number;

  @ApiProperty({ type: [NormalizationDto] })
  changes!: NormalizationDto[];
}

export class RejectedSummaryDto implements RejectedSummary {
  @ApiProperty({ example: 32 })
  line!: number;

  @ApiProperty({ example: 'UpcCode de 11 dígitos (se esperan 12)' })
  reason!: string;

  @ApiProperty({ description: 'Texto original de la línea del CSV' })
  rawLine!: string;
}

export class LoadSummaryDto implements LoadSummary {
  @ApiProperty({
    example: 120,
    description: 'Filas de datos del CSV, sin el encabezado',
  })
  totalRows!: number;

  @ApiProperty({ type: LoadCountsDto })
  categories!: LoadCountsDto;

  @ApiProperty({ type: LoadCountsDto })
  subcategories!: LoadCountsDto;

  @ApiProperty({ type: LoadCountsDto })
  products!: LoadCountsDto;

  @ApiProperty({
    type: LoadCountsDto,
    description: 'Filas apartadas en load_rejects',
  })
  rejects!: LoadCountsDto;

  @ApiProperty({ type: LoadCountsDto })
  users!: LoadCountsDto;

  @ApiProperty({
    type: [NormalizedSummaryDto],
    description: 'Filas cargadas después de una corrección inequívoca',
  })
  normalized!: NormalizedSummaryDto[];

  @ApiProperty({
    type: [RejectedSummaryDto],
    description: 'Filas que no pasaron las validaciones',
  })
  rejected!: RejectedSummaryDto[];
}
