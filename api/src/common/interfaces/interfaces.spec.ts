import { Role } from '../../auth/enums/role.enum';
import { ApiErrorResponse, ApiResponse } from './api-response.interface';
import { JwtPayload } from './jwt-payload.interface';

describe('interfaces compartidas', () => {
  it('Role usa los nombres de rol del enunciado', () => {
    expect(Role.ADMIN).toBe('admin');
    expect(Role.MANAGER).toBe('manager');
  });

  it('ApiResponse envuelve el dato con el código HTTP', () => {
    const response: ApiResponse<string[]> = { status: 200, data: ['a'] };
    expect(response).toEqual({ status: 200, data: ['a'] });
  });

  it('ApiErrorResponse lleva data nula y un mensaje', () => {
    const error: ApiErrorResponse = {
      status: 404,
      data: null,
      message: 'No existe',
    };
    expect(error.data).toBeNull();
  });

  it('JwtPayload solo acepta roles válidos', () => {
    const payload: JwtPayload = { sub: 1, role: Role.ADMIN };
    expect(payload.role).toBe(Role.ADMIN);

    // @ts-expect-error un rol inexistente no compila
    const invalid: JwtPayload = { sub: 1, role: 'superuser' };
    expect(invalid).toBeDefined();
  });
});
