import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import {
  ApiEnvelope,
  ApiErrorEnvelope,
} from '../common/swagger/api-envelope.decorator';
import { LoadSummaryDto } from './dto/load-summary.dto';
import { InitialLoadService } from './initial-load.service';
import { LoadSummary } from './interfaces/load-summary.interface';

@ApiTags('Carga inicial')
@Controller('load')
export class LoadController {
  constructor(private readonly initialLoad: InitialLoadService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Ejecuta la carga inicial del CSV',
    description:
      'No requiere token. Es idempotente por la clave única de cada tabla: ' +
      'los registros que ya existen se ignoran y nunca se pisan. ' +
      'Devuelve un resumen con lo creado, lo normalizado y lo rechazado.',
  })
  @ApiEnvelope(LoadSummaryDto, {
    description: 'Resumen de la carga',
  })
  @ApiErrorEnvelope(
    HttpStatus.INTERNAL_SERVER_ERROR,
    'No se pudo leer el CSV o la carga falló; no se guardó nada',
  )
  run(): Promise<LoadSummary> {
    return this.initialLoad.run();
  }
}
