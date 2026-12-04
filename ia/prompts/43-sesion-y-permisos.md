# 43 · Sesión y permisos (F6)

## Prompt del autor

> Sí, atob es la mejor opción

(Respuesta a mi propuesta de decodificar el payload del JWT en el navegador con `atob`, sin librerías, y tratar el rol como no confiable: solo decide qué se muestra y la API impone el 403.)

## Propuesta de la IA

- `web/src/auth/permissions.ts`: `Map<Role, ReadonlySet<Action>>` (admin: `view`, `create`, `edit`, `delete`; manager: `view`), `can(role, action)` en O(1) y `isRole`. `jwt.ts` lee el payload con `atob` (base64url y UTF-8). `session-storage.ts` guarda `{ token, username, role }` en una sola clave, todo con `try/catch`, y al cargar exige que el rol guardado coincida con el del token.
- `AuthProvider` (en el `layout`): `status` `loading`/`anonymous`/`authenticated`, `signIn`, `signOut`; registra en el cliente HTTP el token y el gestor del 401. `useAuth`, `usePermissions`, `<Can action>` (no renderiza nada sin permiso) y `RequireAuth action?` (sin sesión a `/login`; sin la acción al listado; en `loading` ni muestra ni redirige).
- SDD: 8 specs escritos primero (permisos, JWT, almacenamiento, proveedor, `usePermissions`, `Can`, `RequireAuth` y `layout`) y fallaron por módulo inexistente. Resultado: 293 pruebas, cobertura de `src` 99,4 % con todos los archivos de autenticación al 100 %; `typecheck`, `lint` y `build` en verde.
- **Dos fallos que encontró la verificación, ambos de mis pruebas y no del código:** (1) el ayudante `makeJwt` codificaba con `btoa` (Latin-1) y un JWT real va en UTF-8; lo comprobé comparando con `Buffer.toString("base64url")` antes de corregirlo. (2) El lint marcó 3 errores reales en mi spec (asignar variables externas durante el render, un tipo de retorno que faltaba) y, además, una propiedad obligatoria que `typecheck` detectó y el lint no.
- **Prueba de mutación manual:** 4 fallos introducidos a propósito, cada uno rompió pruebas (4, 2, 4 y 1), y se restauraron los archivos.
- **En un navegador real** (servidor de desarrollo): la página hidrata sin ningún diálogo de error con sesión válida, sin sesión y con la sesión corrupta (`{no es json`); la sesión válida se conserva tras recargar. Una primera lectura de "overlay: true" era el indicador normal de desarrollo de Next, no un error: se comprobó el contenido del portal.

**Corrección de documentación:** el plan aún decía que los errores se cierran a los 8 s, una línea que quedó desfasada tras la decisión 57 de F4; ahora dice 4 s para todos.

**Incidencia abierta (lint intermitente de F2 a F4):** no volvió a aparecer en esta tarea. Los errores de lint que sí aparecieron eran reales, con mensaje, y se corrigieron.

## Refutación o ajuste del autor

Pendiente.
