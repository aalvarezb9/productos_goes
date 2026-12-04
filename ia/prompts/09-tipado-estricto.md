# 09 · Tipado estricto e interfaces compartidas (B1)

## Prompt del autor

> Sí, empieza por tipado estricto y haz push

(Respuesta a la propuesta de la IA de hacer primero la tarea de tipado, para que el interceptor de respuestas naciera ya tipado, y de subir los dos commits pendientes.)

## Propuesta de la IA

- Push de los commits `c9b9583` y `f89a2db`, ya aprobados.
- Tarea `chore(api): habilitar tipado estricto e interfaces compartidas`:
  - `tsconfig` con `strict: true`.
  - ESLint con `no-explicit-any`, `no-floating-promises`, `no-unsafe-argument` y `explicit-function-return-type` en error (antes estaban apagadas o en aviso).
  - Interfaces compartidas: `Role` (`admin`, `manager`), `ApiResponse<T>`, `ApiErrorResponse` y `JwtPayload`.
- SDD: primero un test de las interfaces (valores de `Role`, forma de las respuestas y un `@ts-expect-error` que comprueba que un rol inexistente no compila), que falló por la causa esperada. Antes del cambio se comprobó que `x: any` no daba error en el lint; después sí falla, con `no-explicit-any` y `explicit-function-return-type`.
- Verificación: lint, build y 9 pruebas Jest en verde.

## Refutación o ajuste del autor

Pendiente.
