# 08 · Esqueleto de NestJS (B1)

## Prompt del autor

> Sí, empieza con esa tarea

(Respuesta a la propuesta de la IA de hacer `chore(api): crear esqueleto de NestJS`.)

## Propuesta de la IA

- Crear el proyecto en `api/` con pnpm, `engines` (`>=20 <23`) y `packageManager`, `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`), CORS abierto y puerto desde `API_PORT`.
- Configuración tipada: una interfaz `Env` y `validateEnv`, con tests escritos antes de la implementación (SDD): valores por defecto, conversión del puerto, y fallo si falta `DATABASE_URL` o `JWT_SECRET` o si el puerto es inválido. `ConfigModule` lee el `.env` de la raíz.
- Se quitó el `AppController`/`AppService` de ejemplo.

**Desviación respecto al CLI global:** el CLI de Nest instalado (v12) genera un proyecto con Vitest y oxlint, y el enunciado exige Jest (HU-E1). Se generó el esqueleto con `@nestjs/cli@11`, que usa Jest y ESLint.

**Verificación:** `pnpm exec jest` (5 pruebas), `pnpm build` y ESLint pasan. La API arrancó con `API_PORT=3055` y respondió el preflight con `204` y `Access-Control-Allow-Origin: *`. El puerto 3000 de la máquina estaba ocupado por otro proceso ajeno al proyecto, así que no se pudo probar ahí. `ValidationPipe` se probará con los primeros endpoints, porque aún no hay rutas ni DTOs.

## Refutación o ajuste del autor

Pendiente.
