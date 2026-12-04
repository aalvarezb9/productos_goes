# 07 · Inicio del backend (B1: entorno)

## Prompt del autor

> 1. Sí. 2. Sí, esa es la idea, la UI se encargará de tolerar ese tipo de respuestas.

(Respuestas a las dos preguntas de la IA: empezar por el bloque B1 del plan del backend, y mantener la envoltura `{ status, data }` en `GET /products` en lugar de un arreglo directo.)

## Propuesta de la IA

- Primera tarea de B1, `chore: configurar entorno (node 22, pnpm, variables)`:
  - Node 22.22.2 ya activo; se habilitó pnpm 10 con corepack.
  - `.nvmrc` con `22`.
  - `.env` en la raíz, incluido en el repo porque el enunciado lo pide: variables de Postgres, `DATABASE_URL` local, `API_PORT`, `CSV_PATH` y `JWT_SECRET`, sin `JWT_EXPIRES_IN`.
- La decisión sobre `GET /products` queda registrada: la UI debe tolerar la respuesta envuelta.
- Como la regla de sesión lo exige, el commit se propone y no se ejecuta hasta la aprobación del autor.

## Refutación o ajuste del autor

Pendiente.
