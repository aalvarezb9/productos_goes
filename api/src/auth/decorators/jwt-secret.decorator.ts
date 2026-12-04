import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { readJwtSecret } from '../utils/read-jwt-secret';

/** Extrae el secreto del header `X-Jwt-Secret`; responde 400 si falta o está vacío. */
export const JwtSecret = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string =>
    readJwtSecret(context.switchToHttp().getRequest<Request>()),
);
