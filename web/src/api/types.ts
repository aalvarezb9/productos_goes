/** Respuesta correcta de la API: `data` es un objeto, un arreglo o `null`. */
export interface ApiSuccess<T> {
  status: number;
  data: T;
}

/** Respuesta de error de la API. `detail` solo aparece en los errores inesperados. */
export interface ApiFailure {
  status: number;
  data: null;
  message: string;
  detail?: string;
}
