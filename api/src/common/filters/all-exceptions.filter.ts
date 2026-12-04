import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiErrorResponse } from '../interfaces/api-response.interface';

const UNKNOWN_ERROR_MESSAGE = 'Error desconocido';
const FIRST_SERVER_ERROR_STATUS = 500;

/**
 * Atrapa cualquier excepción y la convierte en `{ status, data: null, message, detail? }`.
 * Ninguna excepción debe tumbar la API:
 *  1. HttpException: respeta su código y su mensaje.
 *  2. Error: 500 con el mensaje técnico completo y su detalle (HU-02.10).
 *  3. Cualquier otro valor lanzado: 500 con "Error desconocido".
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.buildBody(exception);

    if (body.status >= FIRST_SERVER_ERROR_STATUS) {
      this.logger.error(
        body.message,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(body.status).json(body);
  }

  private buildBody(exception: unknown): ApiErrorResponse {
    if (exception instanceof HttpException) {
      return {
        status: exception.getStatus(),
        data: null,
        message: this.httpExceptionMessage(exception),
      };
    }

    if (exception instanceof Error) {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        data: null,
        message: exception.message,
        detail: this.errorDetail(exception),
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      data: null,
      message: UNKNOWN_ERROR_MESSAGE,
    };
  }

  /** Los errores del ValidationPipe traen un arreglo de mensajes; se unen en uno solo. */
  private httpExceptionMessage(exception: HttpException): string {
    const payload = exception.getResponse();
    if (typeof payload === 'string') {
      return payload;
    }
    const message = (payload as { message?: unknown }).message;
    if (Array.isArray(message)) {
      return message.map(String).join('; ');
    }
    return typeof message === 'string' ? message : exception.message;
  }

  /** Detalle del driver de base de datos (si existe) más la traza del error. */
  private errorDetail(error: Error): string {
    const driverDetail = (error as { detail?: unknown }).detail;
    return [
      typeof driverDetail === 'string' ? driverDetail : undefined,
      error.stack,
    ]
      .filter((part): part is string => part !== undefined)
      .join('\n');
  }
}
