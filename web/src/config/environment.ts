/*
 * Configuración del Front: cada valor se escribe aquí, en el propio objeto, y no
 * viene de un `.env`. Para otro entorno se cambia este archivo.
 */

export interface Environment {
  /** Dirección de la API, sin barra final. La llama el navegador del usuario. */
  apiUrl: string;
  /**
   * Secreto con el que la API firma y valida el token; viaja en `X-Jwt-Secret`
   * en todas las peticiones. Debe ser el mismo que `JWT_SECRET` de la API.
   * Va en el código del navegador por diseño del enunciado.
   */
  jwtSecret: string;
}

export const environment: Environment = {
  apiUrl: 'http://localhost:3000',
  jwtSecret: 'upc-dev-secret-cambiar-en-produccion',
};
