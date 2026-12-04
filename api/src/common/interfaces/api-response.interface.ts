/**
 * Cuerpo de una respuesta exitosa: un objeto JSON (getOne), un arreglo de
 * objetos JSON (findAll / query) o `null` cuando la operación no devuelve nada.
 */
export type ApiData = object | null;

export interface ApiResponse<T extends ApiData = ApiData> {
  status: number;
  data: T;
}

export interface ApiErrorResponse {
  status: number;
  data: null;
  message: string;
  detail?: string;
}
