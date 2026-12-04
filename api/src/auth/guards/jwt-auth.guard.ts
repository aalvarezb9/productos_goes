import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TokenExpiredError, verify } from 'jsonwebtoken';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { Role } from '../enums/role.enum';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { readJwtSecret } from '../utils/read-jwt-secret';

const BEARER = /^Bearer\s+(\S+)\s*$/i;
const VALID_ROLES: ReadonlySet<string> = new Set(Object.values(Role));

function isJwtPayload(value: unknown): value is JwtPayload {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { sub, role } = value as Record<string, unknown>;
  return (
    typeof sub === 'number' && typeof role === 'string' && VALID_ROLES.has(role)
  );
}

/**
 * Valida la sesión en cada petición, sin Passport:
 *  1. El secreto llega en el header `X-Jwt-Secret` (400 si falta).
 *  2. El token llega en `Authorization: Bearer` o, si no, en `body.token`.
 *  3. Se verifica con `jsonwebtoken`, aceptando solo HS256, y el payload debe
 *     traer un `sub` numérico y un rol válido (401 en cualquier otro caso).
 * Las rutas marcadas con `@Public()` se saltan todo esto.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const secret = readJwtSecret(request);
    const token = this.extractToken(request);
    request.user = this.verifyToken(token, secret);
    return true;
  }

  /** `Authorization: Bearer` manda; si no hay, se usa el campo `token` del body. */
  private extractToken(request: AuthenticatedRequest): string {
    const bearer = BEARER.exec(request.headers.authorization ?? '');
    if (bearer) {
      return bearer[1];
    }
    const body = request.body as { token?: unknown } | undefined;
    if (typeof body?.token === 'string' && body.token.trim() !== '') {
      return body.token;
    }
    throw new UnauthorizedException('Falta el token');
  }

  private verifyToken(token: string, secret: string): JwtPayload {
    let decoded: unknown;
    try {
      decoded = verify(token, secret, { algorithms: ['HS256'] });
    } catch (error) {
      throw new UnauthorizedException(
        error instanceof TokenExpiredError
          ? 'El token expiró'
          : 'Token inválido',
      );
    }
    if (!isJwtPayload(decoded)) {
      throw new UnauthorizedException('Token inválido');
    }
    return { sub: decoded.sub, role: decoded.role };
  }
}
