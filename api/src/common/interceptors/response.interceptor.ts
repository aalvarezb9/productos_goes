import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Response } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SKIP_ENVELOPE_KEY } from '../decorators/skip-envelope.decorator';
import { ApiData, ApiResponse } from '../interfaces/api-response.interface';

/**
 * Envuelve las respuestas exitosas en `{ status, data }`.
 * `data` es un objeto (getOne), un arreglo de objetos (findAll / query) o
 * `null` cuando el handler no devuelve nada (por ejemplo, un borrado).
 */
@Injectable()
export class ResponseInterceptor<T extends ApiData> implements NestInterceptor<
  T | undefined,
  T | ApiResponse<T | null>
> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T | undefined>,
  ): Observable<T | ApiResponse<T | null>> {
    const skip = this.reflector.getAllAndOverride<boolean | undefined>(
      SKIP_ENVELOPE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skip) {
      return next.handle() as Observable<T>;
    }

    const response = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      map((data): ApiResponse<T | null> => ({
        status: response.statusCode,
        data: data ?? null,
      })),
    );
  }
}
