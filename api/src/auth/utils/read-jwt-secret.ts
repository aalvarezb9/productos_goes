import { BadRequestException } from '@nestjs/common';
import { Request } from 'express';
import { JWT_SECRET_HEADER } from '../auth.constants';

/** Lee el secreto del header `X-Jwt-Secret`; responde 400 si falta o está vacío. */
export function readJwtSecret(request: Pick<Request, 'headers'>): string {
  const secret = request.headers[JWT_SECRET_HEADER.toLowerCase()];
  if (typeof secret !== 'string' || secret.trim() === '') {
    throw new BadRequestException(`Falta el header ${JWT_SECRET_HEADER}`);
  }
  return secret;
}
