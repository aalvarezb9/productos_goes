# 21 · Login con JWT HS256 y guard propio (B4)

## Prompt del autor

> Apruebo tu decisión, pero quiero un cambio. Mejor no uses nestjs/passport ya que es una capa más que bien puede hacer una implementación propia de un guard para validar sesiones/jwt

(Respuesta a la pregunta de la IA sobre firmar el login con `jsonwebtoken` y no con `@nestjs/jwt`, porque el secreto llega en cada petición.)

## Propuesta de la IA

- **Cambio de decisión del autor.** Antes había elegido Passport (con `passport-jwt` y `secretOrKeyProvider`) frente al guard propio que la IA había planteado. Ahora pide el guard propio: una capa menos. Se actualizaron el `CLAUDE.md`, la especificación HU-03 y el plan: un `JwtAuthGuard` global lee el secreto de `X-Jwt-Secret`, el token de `Authorization: Bearer` o de `body.token`, lo verifica con `jsonwebtoken` (HS256) y deja `{ sub, role }` en `request.user`. El guard se implementa en la siguiente tarea.
- **Aprobado:** firmar el login con `jsonwebtoken` y no con `@nestjs/jwt`, que está pensado para un secreto fijo del módulo.
- Tarea `feat(auth): agregar login con JWT HS256`:
  - `GET /auth/login` con `@SkipEnvelope()`: devuelve `{ accessToken }` sin envolver.
  - `@JwtSecret()`: decorador de parámetro que lee `X-Jwt-Secret` y responde 400 si falta o está vacío.
  - `LoginQueryDto` valida `username` y `password` (400 que indica el campo).
  - `AuthService.login` (la lógica vive en el servicio): 401 "Usuario no existe" o "Contraseña incorrecta"; si todo es válido, firma `{ sub, role }` con HS256 y el secreto recibido, sin `expiresIn`.
  - `UsersRepository.findByUsername`: búsqueda por la clave única.
  - Documentado en Swagger (parámetros, 200, 400 y 401).
- SDD: los tests se escribieron primero y fallaron por la causa esperada. Cubren el servicio (token HS256, verifica con el secreto recibido y falla con otro, rol e id del usuario, sin `exp`, los dos mensajes de 401, contraseña sensible a mayúsculas), el controlador (200 sin envoltura, header insensible a mayúsculas, 401, 400 por header faltante o vacío, 400 por parámetros, Swagger) y una prueba de integración con PostgreSQL real que carga el CSV y entra con los usuarios que crea la carga.
- Verificación: 115 pruebas unitarias, 44 con base real, `typecheck`, lint y build en verde. Con la API real y la base de desarrollo: admin y manager reciben su token (200), un usuario inexistente y una contraseña mala reciben 401, y sin el header se recibe 400.

## Refutación o ajuste del autor

Pidió que el token se firme fuera de la respuesta, capturando cualquier error (ver [22](22-error-al-firmar-el-token.md)).
