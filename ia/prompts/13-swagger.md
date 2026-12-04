# 13 · Swagger (B1)

## Prompt del autor

> Sí, empieza con Swagger y haz push

(Respuesta a la propuesta de la IA de hacer `feat(api): documentar la API con swagger` y de subir el commit pendiente del filtro de errores. El push del commit `169e102` se hizo antes de empezar.)

## Propuesta de la IA

- `setupSwagger` monta la interfaz en `/api/docs` y el JSON de OpenAPI en `/api/docs-json` (útil para importarlo en Postman). Documenta el esquema Bearer y la cabecera `X-Jwt-Secret`, esta última como requisito global porque todas las peticiones la llevan.
- Decoradores reutilizables:
  - `@ApiEnvelope(Dto, { isArray, status })`: describe la respuesta envuelta en `{ status, data }`, con `data` como objeto (getOne) o arreglo de objetos (findAll / query).
  - `@ApiErrorEnvelope(status, descripción)`: describe un error con la envoltura de error.
  - `ApiResponseDto` y `ApiErrorResponseDto` publican los esquemas de las envolturas.
- SDD: el spec se escribió primero y falló por la causa esperada. Comprueba que `/api/docs` carga, el título y la versión, los esquemas de seguridad, `findAll` como arreglo, `getOne` como objeto, un código de éxito distinto de 200 y los errores con la envoltura.
- Verificación: `typecheck`, 36 pruebas Jest, lint y build en verde; con la API en marcha, `/api/docs` responde 200 y `/api/docs-json` entrega el documento con los dos esquemas de seguridad.

Dos incidencias resueltas durante la tarea:
- `pnpm add @nestjs/swagger` instaló la versión 12, que exige Nest 12 y este proyecto usa Nest 11. Se fijó `@nestjs/swagger@^11.4.8`, que es la compatible.
- El spec importaba tipos desde una ruta interna del paquete que su `exports` no permite. Se sustituyó por tipos mínimos locales.

## Refutación o ajuste del autor

Pendiente.
