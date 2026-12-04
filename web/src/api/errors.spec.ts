import { ApiError } from './errors';

describe('ApiError', () => {
  it('es un Error con el estado HTTP y el mensaje de la API', () => {
    const error = new ApiError(404, 'El producto 9 no existe');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(404);
    expect(error.message).toBe('El producto 9 no existe');
    expect(error.name).toBe('ApiError');
  });

  it('guarda el detalle técnico cuando la API lo envía', () => {
    const error = new ApiError(500, 'fallo', 'Error: fallo\n    at ...');

    expect(error.detail).toBe('Error: fallo\n    at ...');
  });

  it('sin detalle técnico, detail queda sin definir', () => {
    expect(new ApiError(400, 'campo obligatorio').detail).toBeUndefined();
  });

  it('el estado 0 identifica un fallo de red', () => {
    expect(new ApiError(0, 'sin conexión').status).toBe(0);
  });
});
