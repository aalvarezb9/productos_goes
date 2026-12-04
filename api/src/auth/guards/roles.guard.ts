import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '../enums/role.enum';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

/**
 * El metadato de `@Roles()` es siempre el mismo arreglo para una misma ruta:
 * se convierte en `Set` una sola vez y las siguientes comprobaciones son O(1).
 */
const allowedRolesCache = new WeakMap<Role[], ReadonlySet<Role>>();

function allowedRoles(required: Role[]): ReadonlySet<Role> {
  let allowed = allowedRolesCache.get(required);
  if (!allowed) {
    allowed = new Set(required);
    allowedRolesCache.set(required, allowed);
  }
  return allowed;
}

/**
 * Autoriza por rol, después de `JwtAuthGuard` (que deja el usuario en
 * `request.user`). Sin `@Roles()` basta con estar autenticado; con `@Roles()`
 * el rol del token debe estar en la lista, o se responde 403. Si no hay usuario
 * no hay identidad que autorizar, y se responde 401.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];

    if (
      this.reflector.getAllAndOverride<boolean | undefined>(
        IS_PUBLIC_KEY,
        targets,
      )
    ) {
      return true;
    }

    const required = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      targets,
    );
    if (!required || required.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) {
      throw new UnauthorizedException('Falta la sesión');
    }
    if (!allowedRoles(required).has(user.role)) {
      throw new ForbiddenException(
        'No tienes permisos para realizar esta operación',
      );
    }
    return true;
  }
}
