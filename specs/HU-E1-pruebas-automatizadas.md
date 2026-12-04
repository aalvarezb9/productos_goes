# HU-E1 · Pruebas automatizadas

Prioridad: Extra (obligatoria en este proyecto) · Ámbito: backend

## Historia

Como dueño del producto, quiero pruebas unitarias de las reglas de negocio de productos y de la autenticación, para reducir errores en cambios futuros.

## Casos de uso

### CU-E1.1 Ejecutar las pruebas
- **Actor:** desarrollador o evaluador.
- **Flujo:** ejecuta `pnpm test` en `api/`.
- **Resultado:** todas las pruebas pasan, o se indica cuál falla.

## Criterios de aceptación

**HU-E1.1** Dado el proyecto, cuando ejecuto `pnpm test`, entonces corren las pruebas con Jest y pasan.

**HU-E1.2** Dado el conjunto de pruebas, entonces cubre como mínimo:

| Tema | Pruebas |
|---|---|
| Campos obligatorios | Crear y editar sin `upcCode`, `categoryCode` o `subCategoryCode` devuelve 400 con el campo indicado |
| UPC único | Crear con un `upcCode` existente devuelve 409 |
| Login | Credenciales válidas, usuario inexistente y contraseña incorrecta |
| Permisos por rol | Admin puede escribir; manager recibe 403 en crear, editar y eliminar |

**HU-E1.3** Dado el proyecto, cuando ejecuto `pnpm typecheck`, entonces el compilador de TypeScript valida los tipos, incluidas las pruebas de tipos (`@ts-expect-error`) que Jest no comprueba.

**HU-E1.4** Dado el proyecto, cuando ejecuto `pnpm lint`, entonces no hay `any` explícito ni funciones sin tipo de retorno.

**HU-E1.5** Dado el servicio de PostgreSQL del proyecto en marcha, cuando ejecuto `pnpm test:db`, entonces las pruebas de esquema (`*.db-spec.ts`) corren contra PostgreSQL real, en una base temporal que se crea y se elimina sola sin tocar `productos_upc`. `pnpm test` no necesita base de datos.

## Definición de terminado

- Comandos documentados en el README: `pnpm test`, `pnpm typecheck` y `pnpm lint`.
- Las pruebas nacen de estas especificaciones, antes que el código (SDD).
- Las pruebas de integración usan `supertest` sobre la configuración real (`configureApp`).

## Estado actual

Ya hay pruebas de la configuración tipada, las interfaces, la envoltura de respuestas, el filtro de errores, los handlers de proceso y Swagger.
