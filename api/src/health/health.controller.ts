import { Controller, Get, HttpStatus, UseFilters } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckResult,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../auth/decorators/public.decorator';
import { SkipEnvelope } from '../common/decorators/skip-envelope.decorator';
import { HealthExceptionFilter } from './health-exception.filter';

/** Tiempo máximo para que la base responda al ping. */
const DATABASE_TIMEOUT_MS = 3000;

@ApiTags('Salud')
@Controller('health')
@UseFilters(HealthExceptionFilter)
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
  ) {}

  @Get()
  @Public()
  @SkipEnvelope()
  @HealthCheck()
  @ApiOperation({
    summary: 'Estado de la API y de la base de datos',
    description:
      'Público: no requiere token ni X-Jwt-Secret. No usa la envoltura { status, data }, ' +
      'porque no es un endpoint que se consuma sino que lo leen herramientas de monitoreo y el healthcheck de Docker; ' +
      'devuelve el formato nativo de Terminus.',
  })
  @ApiOkResponse({
    description: 'La API y la base de datos están activas',
    schema: {
      example: {
        status: 'ok',
        info: { api: { status: 'up' }, database: { status: 'up' } },
        error: {},
        details: { api: { status: 'up' }, database: { status: 'up' } },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Algún componente falló; `error` indica cuál y por qué',
    schema: {
      example: {
        status: 'error',
        info: { api: { status: 'up' } },
        error: {
          database: { status: 'down', message: 'Connection terminated' },
        },
        details: {
          api: { status: 'up' },
          database: { status: 'down', message: 'Connection terminated' },
        },
      },
    },
  })
  check(): Promise<HealthCheckResult> {
    return this.health.check([
      () => ({ api: { status: 'up' as const } }),
      () =>
        this.database.pingCheck('database', { timeout: DATABASE_TIMEOUT_MS }),
    ]);
  }
}
