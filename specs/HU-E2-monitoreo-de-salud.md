# HU-E2 · Monitoreo de salud

Prioridad: Extra (obligatoria en este proyecto) · Ámbito: backend

## Historia

Como operador del sistema, quiero un endpoint que indique el estado de la API y de la base de datos, para detectar fallas rápidamente.

## Casos de uso

### CU-E2.1 Consultar el estado del sistema
- **Actores:** operador, y Docker como healthcheck.
- **Flujo:** `GET /health`, sin token.
- **Resultado:** el estado de la API y de la base de datos.

## Criterios de aceptación

**HU-E2.1** Dada la API y la base de datos en marcha, cuando hago `GET /health`, entonces recibo 200 con el formato nativo de Terminus (`status: "ok"`, y `info` y `details` con `api` y `database` en `up`). Es un endpoint que no se consume, así que no usa la envoltura `{ status, data }`.

**HU-E2.2** Dada una base de datos inaccesible, cuando hago `GET /health`, entonces recibo 503 con el cuerpo nativo de Terminus (`status: "error"`, y `error.database` con `status: "down"` y el motivo), que indica qué componente falló. La API sigue figurando como `up` en `info`. No pasa por la envoltura de error.

**HU-E2.3** El endpoint no requiere token ni el header `X-Jwt-Secret`, para que cualquier herramienta de monitoreo pueda consultarlo.

**HU-E2.4** Dado `docker-compose.yml`, entonces el servicio `api` usa `/health` como `healthcheck`, y `web` espera a que `api` esté sano antes de arrancar.

## Definición de terminado

- Implementado con `@nestjs/terminus` y marcado como ruta pública.
- Documentado en Swagger.
- Usado como healthcheck en docker-compose (se completa en la parte de Docker del plan).

## Pruebas asociadas

- Base de datos activa: 200 con `api` y `database` en `up`, sin envoltura.
- Base de datos caída (simulada): 503 con el cuerpo de Terminus, que no lo sustituye el filtro global.
- Base de datos eliminada con la aplicación en marcha (PostgreSQL real): 503 con `error.database` en `down`.
- Sin header ni token: responde igualmente.
