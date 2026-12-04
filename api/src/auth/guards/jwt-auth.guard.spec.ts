import {
  BadRequestException,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { sign } from 'jsonwebtoken';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { Role } from '../enums/role.enum';
import { JwtAuthGuard } from './jwt-auth.guard';

const SECRET = 'secreto-del-front';

function tokenFor(
  payload: object,
  secret = SECRET,
  algorithm: 'HS256' | 'HS512' = 'HS256',
  expiresIn?: number,
): string {
  return sign(payload, secret, {
    algorithm,
    ...(expiresIn === undefined ? {} : { expiresIn }),
  });
}

const adminToken = tokenFor({ sub: 1, role: Role.ADMIN });

/** Token sin firma (`alg: none`), el ataque clásico contra los JWT. */
function unsignedToken(payload: object): string {
  const encode = (value: object): string =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.`;
}

describe('JwtAuthGuard', () => {
  const isPublic = jest.fn<boolean | undefined, unknown[]>();
  const reflector = { getAllAndOverride: isPublic } as unknown as Reflector;
  const guard = new JwtAuthGuard(reflector);

  beforeEach(() => {
    isPublic.mockReset();
    isPublic.mockReturnValue(undefined);
  });

  function run(request: Partial<AuthenticatedRequest>): boolean {
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => run,
      getClass: () => JwtAuthGuard,
    } as unknown as ExecutionContext;
    return guard.canActivate(context);
  }

  function requestWith(
    headers: Record<string, string>,
    body: unknown = {},
  ): Partial<AuthenticatedRequest> {
    return { headers, body };
  }

  describe('rutas públicas', () => {
    it('deja pasar una ruta marcada con @Public() sin pedir nada', () => {
      isPublic.mockReturnValue(true);
      expect(run(requestWith({}))).toBe(true);
    });
  });

  describe('header X-Jwt-Secret', () => {
    it('si falta responde 400', () => {
      const request = requestWith({ authorization: `Bearer ${adminToken}` });
      expect(() => run(request)).toThrow(BadRequestException);
      expect(() => run(request)).toThrow('Falta el header X-Jwt-Secret');
    });

    it('si está vacío responde 400', () => {
      const request = requestWith({
        'x-jwt-secret': '  ',
        authorization: `Bearer ${adminToken}`,
      });
      expect(() => run(request)).toThrow(BadRequestException);
    });
  });

  describe('token ausente', () => {
    it('sin Authorization ni body.token responde 401', () => {
      const request = requestWith({ 'x-jwt-secret': SECRET });
      expect(() => run(request)).toThrow(UnauthorizedException);
      expect(() => run(request)).toThrow('Falta el token');
    });

    it('un esquema distinto de Bearer no cuenta como token', () => {
      const request = requestWith({
        'x-jwt-secret': SECRET,
        authorization: `Basic ${adminToken}`,
      });
      expect(() => run(request)).toThrow('Falta el token');
    });

    it('un body.token vacío no cuenta como token', () => {
      const request = requestWith({ 'x-jwt-secret': SECRET }, { token: '' });
      expect(() => run(request)).toThrow('Falta el token');
    });
  });

  describe('token válido', () => {
    it('en Authorization: Bearer deja pasar y guarda { sub, role } en request.user', () => {
      const request = requestWith({
        'x-jwt-secret': SECRET,
        authorization: `Bearer ${adminToken}`,
      });
      expect(run(request)).toBe(true);
      expect(request.user).toEqual({ sub: 1, role: Role.ADMIN });
    });

    it('el esquema Bearer no distingue mayúsculas de minúsculas', () => {
      const request = requestWith({
        'x-jwt-secret': SECRET,
        authorization: `bearer ${adminToken}`,
      });
      expect(run(request)).toBe(true);
    });

    it('en body.token deja pasar (crear y editar)', () => {
      const managerToken = tokenFor({ sub: 2, role: Role.MANAGER });
      const request = requestWith(
        { 'x-jwt-secret': SECRET },
        { token: managerToken, upcCode: '123456789012' },
      );
      expect(run(request)).toBe(true);
      expect(request.user).toEqual({ sub: 2, role: Role.MANAGER });
    });

    it('si hay token en los dos sitios, manda Authorization', () => {
      const request = requestWith(
        {
          'x-jwt-secret': SECRET,
          authorization: `Bearer ${adminToken}`,
        },
        { token: 'basura' },
      );
      expect(run(request)).toBe(true);
    });

    it('un token sin exp (no expira) es válido', () => {
      const request = requestWith({
        'x-jwt-secret': SECRET,
        authorization: `Bearer ${adminToken}`,
      });
      expect(run(request)).toBe(true);
    });
  });

  describe('token inválido: 401', () => {
    const rejects = (headers: Record<string, string>, body?: unknown): void => {
      const request = requestWith(headers, body);
      expect(() => run(request)).toThrow(UnauthorizedException);
      expect(() => run(request)).toThrow('Token inválido');
    };

    it('firmado con otro secreto', () => {
      rejects({
        'x-jwt-secret': SECRET,
        authorization: `Bearer ${tokenFor({ sub: 1, role: Role.ADMIN }, 'otro')}`,
      });
    });

    it('verificado con otro secreto del header', () => {
      rejects({
        'x-jwt-secret': 'secreto-distinto',
        authorization: `Bearer ${adminToken}`,
      });
    });

    it('malformado', () => {
      rejects({
        'x-jwt-secret': SECRET,
        authorization: 'Bearer esto-no-es-un-jwt',
      });
    });

    it('sin firma (alg: none)', () => {
      rejects({
        'x-jwt-secret': SECRET,
        authorization: `Bearer ${unsignedToken({ sub: 1, role: Role.ADMIN })}`,
      });
    });

    it('firmado con otro algoritmo (HS512) aunque el secreto sea correcto', () => {
      rejects({
        'x-jwt-secret': SECRET,
        authorization: `Bearer ${tokenFor({ sub: 1, role: Role.ADMIN }, SECRET, 'HS512')}`,
      });
    });

    it('con un rol que no existe', () => {
      rejects({
        'x-jwt-secret': SECRET,
        authorization: `Bearer ${tokenFor({ sub: 1, role: 'superuser' })}`,
      });
    });

    it('sin identificador de usuario', () => {
      rejects({
        'x-jwt-secret': SECRET,
        authorization: `Bearer ${tokenFor({ role: Role.ADMIN })}`,
      });
    });

    it('con body.token inválido', () => {
      rejects({ 'x-jwt-secret': SECRET }, { token: 'basura' });
    });
  });

  it('un token que sí trae exp y ya venció responde 401 "El token expiró"', () => {
    const expired = tokenFor(
      { sub: 1, role: Role.ADMIN },
      SECRET,
      'HS256',
      -10,
    );
    const request = requestWith({
      'x-jwt-secret': SECRET,
      authorization: `Bearer ${expired}`,
    });
    expect(() => run(request)).toThrow(UnauthorizedException);
    expect(() => run(request)).toThrow('El token expiró');
  });
});
