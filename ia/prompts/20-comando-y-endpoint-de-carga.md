# 20 · Comando y endpoint de carga (B3)

## Prompt del autor

> Sí, empieza con esa tarea

(Respuesta a la propuesta de hacer `feat(load): exponer comando y endpoint de carga`.)

## Propuesta de la IA

- `InitialLoadService`: lee el CSV de `CSV_PATH` y delega en `LoadService`; si el archivo no existe, falla con un mensaje que incluye la ruta. La lectura del archivo no está en el controlador, que solo delega.
- `POST /load`: público (sin token ni cabeceras), responde 200 con el resumen en `{ status, data }`; documentado en Swagger con `@ApiEnvelope(LoadSummaryDto)` y su error 500. Un fallo se informa con la envoltura de error y el detalle técnico.
- `pnpm load` (desarrollo) y `pnpm load:prod` (compilado, para Docker): arrancan el contexto de Nest, ejecutan la carga e imprimen el resumen legible, con las filas normalizadas y las rechazadas; terminan con código 0, o con 1 y un mensaje si falla.
- `CSV_PATH` por defecto `../data/productos.csv`, relativo a `api/`, como la ruta del `.env`. En la propuesta previa se había hablado de resolverlo desde la raíz del repo; se eligió esta variante, más simple.
- SDD: los tests se escribieron primero y fallaron por la causa esperada: formato del resumen, lectura del archivo (incluido UTF-8 y archivo inexistente), controlador (200, error 500 y Swagger) y una prueba de punta a punta con la base real que llama a `POST /load` dos veces.
- Verificación: 99 pruebas unitarias, 39 con base real, `typecheck`, lint y build en verde. Con la base de desarrollo: `pnpm load` carga 111 productos y 9 rechazadas; la segunda ejecución no crea nada; un CSV inexistente termina con código 1. Con la API real en marcha, `POST /load` devuelve 200 sin token y Swagger documenta el endpoint.

**Incidencia.** Los tests nuevos no llegaban a ejecutarse: `@nestjs/config` 12 es solo ESM y Jest (CommonJS) no puede cargarlo. En una tarea anterior se había dejado esa versión porque su `peerDependencies` admite Nest 11, pero el fallo de ejecución demostró que no es compatible. Se pasó a `@nestjs/config@^4` y se revisó que todas las `@nestjs/*` estén en la línea 11. Se dejó escrito en el `CLAUDE.md`.

**Pendiente de la tarea de autenticación (B4).** `POST /load` es público solo porque todavía no existe el guard global; cuando se cree, hay que marcarlo con `@Public()`, como indica `HU-03.6`.

## Refutación o ajuste del autor

Pendiente.
