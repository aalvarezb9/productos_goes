# HU-03 · Sesión (Front)

Criterios de Front de [HU-03](../HU-03-autenticacion.md): pantalla de login, sesión en `localStorage` y cierre de sesión.

## Casos de uso

### CU-F03.1 Iniciar sesión
- **Actor:** admin o manager.
- **Flujo:** abre `/login`, escribe usuario y contraseña, pulsa "Iniciar sesión".
- **Resultado:** el token queda guardado, entra al listado y ve un toast "Sesión iniciada".

### CU-F03.2 Mantener la sesión
- **Actor:** el mismo.
- **Flujo:** recarga la página o vuelve más tarde.
- **Resultado:** sigue dentro, sin volver a iniciar sesión (el token no expira).

### CU-F03.3 Cerrar sesión
- **Actor:** el mismo.
- **Flujo:** pulsa "Cerrar sesión" en la barra superior.
- **Resultado:** el token se descarta y vuelve a `/login`.

## Criterios de aceptación

**HU-03.4a** Dada la pantalla de login, cuando ingreso un usuario y una contraseña válidos, entonces se llama a `GET /auth/login?username=…&password=…` con el header `X-Jwt-Secret` (el `JWT_SECRET` de la configuración del Front), el token recibido queda guardado en `localStorage`, accedo al catálogo y veo el toast "Sesión iniciada".

**HU-03.4b** Dada una sesión iniciada, cuando el Front envía cualquier petición, entonces lleva el token (en `Authorization: Bearer` en las lecturas y el borrado, y en el campo `token` del body al crear y editar) y el header `X-Jwt-Secret`.

**HU-03.4c** Dada una sesión iniciada, cuando recargo la página, entonces la sesión se mantiene: el token se lee de `localStorage`, se conserva el usuario y el rol, y no se vuelve a pedir el login.

**HU-03.4d** Dado el login, entonces la sesión guarda `{ token, username, role }`: el `username` es el que se escribió, porque el token solo lleva `sub` y `role`, y el rol se lee del payload del JWT.

**HU-03.2a** Dadas credenciales inválidas, cuando intento iniciar sesión, entonces veo el mensaje de la API en un toast ("Usuario no existe" o "Contraseña incorrecta") y no entro.

**HU-03.2b** Dado un login con un campo vacío, entonces no se envía la petición y cada campo vacío muestra su error.

**HU-03.6** Dada una sesión iniciada, cuando cierro sesión, entonces el token se descarta de `localStorage`, veo el toast "Sesión cerrada" y vuelvo a la pantalla de login.

**HU-03.7** Dada una sesión cuyo token la API rechaza (401), cuando hago cualquier petición, entonces se muestra el mensaje en un toast, la sesión se descarta y vuelvo al login.

**HU-03.8** Dado `localStorage` no disponible o que lanza un error (navegación privada, datos bloqueados), entonces la aplicación no se rompe: se comporta como sin sesión y la lectura y la escritura están protegidas con `try/catch`.

**HU-03.9** Dado que se lee `localStorage` solo después de montar el componente, entonces no hay desajuste de hidratación: mientras se lee se muestra un estado de carga y no el login por un instante.

**HU-03.10** Dado un usuario con sesión, cuando entra a `/login`, entonces se le lleva al listado.

## Definición de terminado

- Pantalla de login y cierre de sesión funcionando.
- El secreto vive en la configuración del Front (`web/src/config/environment.ts`), con el mismo valor que el `JWT_SECRET` de la API.
- Sin ninguna llamada a `fetch` fuera del cliente HTTP.

## Pruebas asociadas

- Cliente HTTP: cabeceras de login, lectura, escritura y borrado; token en el body.
- Almacenamiento: guardar, leer y borrar la sesión; `localStorage` que lanza; JSON corrupto.
- `AuthProvider`: persistencia entre montajes, estado de carga, rol leído del JWT.
- Pantalla de login: éxito, los dos 401 en un toast, campos vacíos, redirección si ya hay sesión.
- Cierre de sesión: descarta el token, toast y redirección.
