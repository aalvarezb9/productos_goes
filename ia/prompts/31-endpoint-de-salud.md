# 31 · Endpoint de salud (B6)

## Prompt del autor

> El endpoint de health no importa porque no se consume. La regla del mismo formato de respuesta es para endpoints consumibles (excepto login)

(Respuesta a la propuesta de la IA de adaptar el formato de Terminus a la envoltura `{ status, data }` en `GET /health`, y a la pregunta de si aprobaba esa decisión.)

## Propuesta de la IA

- **Decisión del autor aplicada**: `/health` no usa la envoltura. Devuelve el formato nativo de Terminus (`status`, `info`, `error`, `details`), con `@SkipEnvelope()`. La regla de la envoltura pasó a ser "para los endpoints que se consumen", con dos excepciones: el login y `/health`. Se actualizaron el `CLAUDE.md` y las especificaciones.
- **Consecuencia que la IA detectó y resolvió**: si el 503 lo manejara el filtro global, Terminus perdería su cuerpo (qué componente cayó y por qué) y quedaría un mensaje genérico. Un `HealthExceptionFilter` propio de la ruta, que tiene prioridad sobre el global, deja pasar el cuerpo nativo con su código 503.
- `GET /health`, público (`@Public()`): comprueba la API y, con `TypeOrmHealthIndicator.pingCheck`, la base de datos, con un tiempo límite de 3 segundos. Documentado en Swagger con sus respuestas 200 y 503.
- **Versión de la dependencia**: `@nestjs/terminus@^11.1.1`, la línea de Nest 11 (la 12.x es de Nest 12), fijada desde el principio según la regla del `CLAUDE.md`.
- SDD: los tests se escribieron primero y fallaron por la causa esperada. El controlador (con Terminus real y el indicador de la base sustituido) cubre: 200 con `api` y `database` en `up`, que no hay envoltura, el tiempo límite, 503 con `error.database` en `down` y el motivo, que la API sigue como `up`, que el filtro global no sustituye el cuerpo de Terminus, que es público estando activos los dos guards globales y Swagger. La prueba con PostgreSQL real comprueba el 200 y, después, elimina la base con la aplicación en marcha y comprueba que responde 503 indicando que cayó la base y no la API.
- Verificación: 334 pruebas unitarias, 109 con base real, `typecheck`, lint y build en verde.

Queda para la parte de Docker usar este endpoint como `healthcheck` del servicio `api` (criterio HU-E2.4).

## Refutación o ajuste del autor

Pendiente.
