import { Role } from '../../auth/enums/role.enum';
import { ApiErrorResponse, ApiResponse } from './api-response.interface';
import { JwtPayload } from './jwt-payload.interface';

describe('interfaces compartidas', () => {
  it('Role usa los nombres de rol del enunciado', () => {
    expect(Role.ADMIN).toBe('admin');
    expect(Role.MANAGER).toBe('manager');
  });

  it('ApiResponse admite un objeto JSON (getOne) o un arreglo de objetos (findAll)', () => {
    const one: ApiResponse<{ id: number }> = { status: 200, data: { id: 1 } };
    const many: ApiResponse<{ id: number }[]> = {
      status: 200,
      data: [{ id: 1 }, { id: 2 }],
    };
    expect(one.data).toEqual({ id: 1 });
    expect(many.data).toHaveLength(2);
  });

  it('ApiResponse no admite un dato primitivo', () => {
    // @ts-expect-error un string suelto no es un JSON ni un arreglo de JSON
    const invalid: ApiResponse<string> = { status: 200, data: 'texto' };
    expect(invalid).toBeDefined();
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
