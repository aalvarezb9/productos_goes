# 05 · Login fuera de la envoltura estándar

## Prompt del autor

> Sí, excluyo el login para que devuelva el estándar de la industria.

(Respuesta a la duda de la IA: la envoltura `{ status, data }` movía el token a `data.accessToken` en vez de `{ accessToken }` como pide HU-03.)

## Propuesta de la IA

Actualizar [`planes/01-plan-backend.md`](../planes/01-plan-backend.md):

- Decorador `@SkipEnvelope()` (metadato leído por el interceptor con `Reflector`) aplicado a `GET /auth/login`, que devuelve `{ accessToken }` directo.
- Los errores 401 del login siguen usando la envoltura de error estándar.
- El test del interceptor cubre una ruta con `@SkipEnvelope()`.
- Queda abierto un solo punto sobre la envoltura: `GET /products` devuelve `{ status, data: [...] }` y no un arreglo directo.

Se interpretó "estándar de la industria" como `{ accessToken }` sin envoltura, que además coincide con HU-03.

## Refutación o ajuste del autor

Pendiente.
