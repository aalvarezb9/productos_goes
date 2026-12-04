# HU-03 · Autenticación

Prioridad: Must · Ámbito: backend (los criterios del Front se listan al final)

## Historia

Como dueño del catálogo, quiero que solo usuarios autenticados puedan acceder al sistema, para proteger la información del catálogo.

## Casos de uso

### CU-03.1 Iniciar sesión
- **Actor:** cualquier usuario con cuenta.
- **Flujo:** `GET /auth/login?username=@username&password=@password` con el header `X-Jwt-Secret`.
- **Resultado:** `{ accessToken }`, o 401 con el motivo.

### CU-03.2 Acceder a un recurso protegido
- **Actores:** admin, manager.
- **Flujo:** petición con `X-Jwt-Secret` y el token (en `Authorization: Bearer` o, en escritura, en el body).
- **Resultado:** acceso, 401 si el token falta o es inválido, 403 si el rol no alcanza.

## Criterios de aceptación

**HU-03.1** Dadas credenciales válidas, cuando hago `GET /auth/login?username=...&password=...` con el header `X-Jwt-Secret`, entonces recibo 200 con `{ accessToken }` (sin la envoltura `{ status, data }`) y el token es un JWT firmado con HMAC-SHA256 (HS256) usando el secreto que envié, con mi rol incluido (`role`) y **sin** fecha de expiración (`exp`).

**HU-03.2** Dadas credenciales inválidas, cuando intento iniciar sesión, entonces recibo 401 con un mensaje que distingue los dos casos: "Usuario no existe" o "Contraseña incorrecta".

**HU-03.2b** Dada una petición sin el header `X-Jwt-Secret`, cuando intento iniciar sesión o acceder a un recurso, entonces recibo 400 con un mensaje que indica que falta el header.

**HU-03.2c** Dado un fallo al firmar el token, cuando intento iniciar sesión, entonces recibo 500 con la envoltura de error, un mensaje que empieza por "Error en el login" que indica el motivo, y el detalle técnico. No es un 401: no es un problema de credenciales. El error original se conserva como causa.

**HU-03.3** Dada una petición a productos o categorías sin token, con un token malformado o firmado con otro secreto, cuando la envío, entonces recibo 401.

**HU-03.4** Dado un token válido, cuando lo envío en `Authorization: Bearer` (lecturas) o en el campo `token` del body (crear y editar), entonces la petición se autentica, y la API verifica el token con el secreto recibido en `X-Jwt-Secret`.

**HU-03.5** Dado un usuario con rol `manager`, cuando intenta crear, editar o eliminar un producto, entonces recibo 403.

**HU-03.6** Las rutas `GET /auth/login`, `POST /load`, `GET /health` y la documentación (`/api/docs`) no requieren token.

**HU-03.7** Dada una petición desde cualquier origen, cuando llega a la API, entonces se acepta (CORS abierto).

## Definición de terminado

- Endpoint de login funcionando con la URL indicada.
- El token no expira.
- Autenticación con un `JwtAuthGuard` propio, sin Passport: el secreto se obtiene en cada petición del header `X-Jwt-Secret`, el token del `Authorization` o del body, y se verifica con `jsonwebtoken` (HS256).
- El rol se aplica con `@Roles()` y `RolesGuard`; las rutas sin `@Roles()` solo exigen estar autenticado.

## Desviaciones

- Las respuestas de error del login usan la envoltura de error; solo el éxito del login queda fuera de `{ status, data }`.

## Criterios solo de Front (se especifican con esa parte)

Token guardado en `localStorage` y envío del token y de `X-Jwt-Secret` en cada petición (criterio 4), cierre de sesión que descarta el token y vuelve al login (6), y pantallas de login y logout.

## Pruebas asociadas

- Login correcto (forma sin envoltura, `alg: HS256`, `role`, sin `exp`), usuario inexistente y contraseña incorrecta.
- Token ausente, malformado y firmado con otro secreto.
- Token por `Authorization` y por `body.token`.
- `RolesGuard`: sin metadato pasa, rol permitido pasa, manager en ruta de admin da 403.
