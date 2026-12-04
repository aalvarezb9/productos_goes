/**
 * Error de una petición al backend. `status` es el código HTTP de la API, o 0
 * cuando no hubo respuesta (fallo de red). `detail` es el detalle técnico que
 * la API añade solo a los errores inesperados.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly detail?: string;

  constructor(status: number, message: string, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}
