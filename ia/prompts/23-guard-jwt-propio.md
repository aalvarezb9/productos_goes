# 24 · Guard JWT propio y rutas públicas (B4)

## Prompt del autor

> Sí, empieza y sube el commit

(Respuesta a la propuesta de hacer `feat(auth): validar token con un guard propio` y de subir `48d7c35`, que se subió antes de empezar.)

## Propuesta de la IA

- `JwtAuthGuard` global y propio, sin Passport:
  1. El secreto viene del header `X-Jwt-Secret`; si falta o está vacío, 400.
  2. El token viene de `Authorization: Bearer` (el esquema no distingue mayúsculas) o, si no está, de `body.token`. Si hay en los dos sitios, manda `Authorization`. Sin token, 401 "Falta el token".
  3. Se verifica con `jsonwebtoken` aceptando **solo HS256**: se rechazan `alg: none`, otro algoritmo (HS512) y cualquier firma con otro secreto. El payload debe traer un `sub` numérico y un rol válido (se comprueba con un `Set`, O(1)); si no, 401 "Token inválido". Un token con `exp` vencido responde "El token expiró".
  4. Deja `{ sub, role }` en `request.user`.
- `@Public()`: saca una ruta del guard. Se aplicó a `GET /auth/login` y `POST /load`. El registro es global mediante `APP_GUARD` en `AuthModule`; `/health` se marcará en su tarea, y Swagger no pasa por el guard porque lo sirve el propio `SwaggerModule`.
- Se extrajo `readJwtSecret`, usado por el guard y por el decorador `@JwtSecret()`, para no duplicar la lectura del header.
- SDD: los tests se escribieron primero y fallaron por la causa esperada. Unitarios del guard (rutas públicas, header, token ausente, token válido por los dos sitios, y ocho formas de token inválido) y pruebas HTTP con `supertest` con un controlador de prueba, incluido un DTO que declara el campo `token` para que `forbidNonWhitelisted` no lo rechace. La prueba de punta a punta de `POST /load` ahora corre con el guard global activo y comprueba que sigue siendo público.
- Verificación: 146 pruebas unitarias, 44 con base real, `typecheck`, lint y build en verde. Con la API real: `POST /load`, `GET /auth/login` y `/api/docs` responden sin token.

## Refutación o ajuste del autor

Pendiente.
