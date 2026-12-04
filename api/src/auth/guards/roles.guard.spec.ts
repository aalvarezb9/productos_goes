import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Role } from '../enums/role.enum';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let isPublic: boolean | undefined;
  let required: Role[] | undefined;

  const reflector = {
    getAllAndOverride: (key: string): unknown =>
      key === IS_PUBLIC_KEY
        ? isPublic
        : key === ROLES_KEY
          ? required
          : undefined,
  } as unknown as Reflector;
  const guard = new RolesGuard(reflector);

  beforeEach(() => {
    isPublic = undefined;
    required = undefined;
  });

  function run(user?: AuthenticatedRequest['user']): boolean {
    const request = { user } as Partial<AuthenticatedRequest>;
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => run,
      getClass: () => RolesGuard,
    } as unknown as ExecutionContext;
    return guard.canActivate(context);
  }

  const admin = { sub: 1, role: Role.ADMIN };
  const manager = { sub: 2, role: Role.MANAGER };

  describe('rutas sin @Roles()', () => {
    it('basta con estar autenticado: pasa cualquier rol', () => {
      expect(run(admin)).toBe(true);
      expect(run(manager)).toBe(true);
    });

    it('una lista de roles vacía se trata como sin restricción', () => {
      required = [];
      expect(run(manager)).toBe(true);
    });
  });

  describe('rutas públicas', () => {
    it('se saltan la comprobación, aunque no haya usuario ni roles definidos', () => {
      isPublic = true;
      required = [Role.ADMIN];
      expect(run(undefined)).toBe(true);
    });
  });

  describe('rutas con @Roles()', () => {
    it('deja pasar a un rol permitido', () => {
      required = [Role.ADMIN];
      expect(run(admin)).toBe(true);
    });

    it('responde 403 a un rol no permitido', () => {
      required = [Role.ADMIN];
      expect(() => run(manager)).toThrow(ForbiddenException);
      expect(() => run(manager)).toThrow(
        'No tienes permisos para realizar esta operación',
      );
    });

    it('con varios roles permitidos, deja pasar a cualquiera de ellos', () => {
      required = [Role.ADMIN, Role.MANAGER];
      expect(run(admin)).toBe(true);
      expect(run(manager)).toBe(true);
    });

    it('sin usuario autenticado responde 401 y no 403: no hay identidad que autorizar', () => {
      required = [Role.ADMIN];
      expect(() => run(undefined)).toThrow(UnauthorizedException);
      expect(() => run(undefined)).not.toThrow(ForbiddenException);
    });

    it('repetir la comprobación con la misma lista de roles da el mismo resultado', () => {
      required = [Role.ADMIN];
      expect(run(admin)).toBe(true);
      expect(run(admin)).toBe(true);
      expect(() => run(manager)).toThrow(ForbiddenException);
      expect(() => run(manager)).toThrow(ForbiddenException);
    });
  });
});
