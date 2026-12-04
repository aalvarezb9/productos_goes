# 10 · Respuesta estándar `{ status, data }` (B1)

## Prompt del autor

> Sí, empieza con esa tarea

(Respuesta a la propuesta de la IA de hacer `feat(api): estandarizar respuestas con status y data`.)

## Propuesta de la IA

- `ResponseInterceptor` global, tipado con `ApiResponse<T>`, que envuelve las respuestas exitosas en `{ status, data }` usando el código HTTP real de la respuesta.
- Decorador `@SkipEnvelope()` (metadato leído con `Reflector`) para excluir rutas, como el login.
- Se extrajo la configuración global (CORS, `ValidationPipe`, interceptor) a `configureApp`, usada por `main.ts` y por los tests, de modo que las pruebas ejercitan la configuración real y no una copia.
- SDD: el spec se escribió primero y falló por la causa esperada. Usa un controlador de prueba con `supertest` y cubre: respuesta envuelta, `status` igual al código HTTP (201 en un POST), ruta con `@SkipEnvelope()` sin envolver y, de paso, el `ValidationPipe` global (400 sin campos obligatorios y 400 con campos no declarados). Esto cierra la verificación que había quedado pendiente en la tarea del esqueleto.
- Verificación: pruebas Jest, lint y build en verde; la API arranca y responde CORS. Esta tarea se ajustó después con el prompt [11](11-data-objeto-o-arreglo.md).

Queda fuera de esta tarea, y es la siguiente: los errores aún no usan la envoltura de error. Un 400 del `ValidationPipe` sigue saliendo con el formato por defecto de Nest hasta que exista `AllExceptionsFilter`.

## Refutación o ajuste del autor

Pendiente.
