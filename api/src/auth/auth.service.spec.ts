import { UnauthorizedException } from '@nestjs/common';
import { decode, JwtPayload as StandardClaims, verify } from 'jsonwebtoken';
import { User } from '../database/entities/user.entity';
import { Role } from './enums/role.enum';
import { AuthService } from './auth.service';
import { UsersRepository } from './users.repository';

const SECRET = 'secreto-del-front';

const admin = {
  id: 1,
  username: 'admin@prueba.local',
  password: 'Admin123!',
  role: Role.ADMIN,
} as User;

const manager = {
  id: 2,
  username: 'manager@prueba.local',
  password: 'Manager123!',
  role: Role.MANAGER,
} as User;

describe('AuthService.login', () => {
  const findByUsername = jest.fn<Promise<User | null>, [string]>();
  const service = new AuthService({
    findByUsername,
  } as unknown as UsersRepository);

  beforeEach(() => {
    findByUsername.mockReset();
    findByUsername.mockImplementation((username) =>
      Promise.resolve(
        [admin, manager].find((u) => u.username === username) ?? null,
      ),
    );
  });

  it('con credenciales válidas devuelve un accessToken', async () => {
    const result = await service.login(admin.username, admin.password, SECRET);
    expect(Object.keys(result)).toEqual(['accessToken']);
    expect(typeof result.accessToken).toBe('string');
  });

  it('el token es un JWT firmado con HS256', async () => {
    const { accessToken } = await service.login(
      admin.username,
      admin.password,
      SECRET,
    );
    const decoded = decode(accessToken, { complete: true });
    expect(decoded?.header.alg).toBe('HS256');
    expect(decoded?.header.typ).toBe('JWT');
  });

  it('se firma con el secreto recibido: verifica con él y falla con otro', async () => {
    const { accessToken } = await service.login(
      admin.username,
      admin.password,
      SECRET,
    );
    expect(() =>
      verify(accessToken, SECRET, { algorithms: ['HS256'] }),
    ).not.toThrow();
    expect(() =>
      verify(accessToken, 'otro-secreto', { algorithms: ['HS256'] }),
    ).toThrow();
  });

  it('incluye el rol y el id del usuario', async () => {
    const adminToken = await service.login(
      admin.username,
      admin.password,
      SECRET,
    );
    const managerToken = await service.login(
      manager.username,
      manager.password,
      SECRET,
    );
    const adminClaims = verify(
      adminToken.accessToken,
      SECRET,
    ) as StandardClaims;
    const managerClaims = verify(
      managerToken.accessToken,
      SECRET,
    ) as StandardClaims;
    expect(adminClaims).toMatchObject({ sub: 1, role: 'admin' });
    expect(managerClaims).toMatchObject({ sub: 2, role: 'manager' });
  });

  it('el token no expira: no tiene la declaración exp', async () => {
    const { accessToken } = await service.login(
      admin.username,
      admin.password,
      SECRET,
    );
    const claims = verify(accessToken, SECRET) as StandardClaims;
    expect(claims.exp).toBeUndefined();
  });

  it('si el usuario no existe responde 401 "Usuario no existe"', async () => {
    const attempt = service.login('nadie@prueba.local', 'x', SECRET);
    await expect(attempt).rejects.toThrow(UnauthorizedException);
    await expect(attempt).rejects.toThrow('Usuario no existe');
  });

  it('si la contraseña es incorrecta responde 401 "Contraseña incorrecta"', async () => {
    const attempt = service.login(admin.username, 'mala', SECRET);
    await expect(attempt).rejects.toThrow(UnauthorizedException);
    await expect(attempt).rejects.toThrow('Contraseña incorrecta');
  });

  it('la contraseña distingue mayúsculas de minúsculas', async () => {
    await expect(
      service.login(admin.username, 'admin123!', SECRET),
    ).rejects.toThrow('Contraseña incorrecta');
  });

  describe('si falla la firma del token', () => {
    // Un BigInt no se puede serializar a JSON, así que  falla de verdad.
    const unsignable = { ...admin, id: BigInt(1) } as unknown as User;

    beforeEach(() => {
      findByUsername.mockResolvedValue(unsignable);
    });

    it('informa que hubo un error en el login e incluye el motivo', async () => {
      const attempt = service.login(
        unsignable.username,
        unsignable.password,
        SECRET,
      );
      await expect(attempt).rejects.toThrow('Error en el login');
      await expect(attempt).rejects.toThrow(/BigInt/);
    });

    it('no responde 401: no es un problema de credenciales', async () => {
      const attempt = service.login(
        unsignable.username,
        unsignable.password,
        SECRET,
      );
      await expect(attempt).rejects.not.toThrow(UnauthorizedException);
    });

    it('conserva el error original como causa', async () => {
      const error = await service
        .login(unsignable.username, unsignable.password, SECRET)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).cause).toBeInstanceOf(TypeError);
    });
  });
});
