import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * `/health` no es un endpoint que se consuma: lo leen herramientas de
 * monitoreo y el healthcheck de Docker, que solo miran el código HTTP. Cuando
 * algo falla, Terminus lanza un 503 cuyo cuerpo dice qué componente cayó y por
 * qué; este filtro, que tiene prioridad sobre el global en esta ruta, lo deja
 * pasar tal cual en vez de reemplazarlo por la envoltura de error.
 */
@Catch(ServiceUnavailableException)
export class HealthExceptionFilter implements ExceptionFilter<ServiceUnavailableException> {
  catch(exception: ServiceUnavailableException, host: ArgumentsHost): void {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(exception.getStatus())
      .json(exception.getResponse());
  }
}
