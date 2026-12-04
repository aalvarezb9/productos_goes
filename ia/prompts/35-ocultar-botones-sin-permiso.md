# 35 · Ocultar los botones sin permiso

## Prompt del autor

> También toma en cuenta la validación de roles para ocultar aquellos botones a los cuales no se tiene permiso

(Mensaje enviado mientras la IA actualizaba el plan con el indicador de carga.)

## Propuesta de la IA

El plan ya contemplaba que el manager no viera crear, editar ni eliminar, pero como un caso suelto de la tarea del borrado. El requisito se generalizó en un mecanismo central, para que ninguna pantalla tenga que acordarse de aplicarlo:

- **Tabla de permisos** (`Map<Role, Set<Action>>`, O(1)) con las acciones `view`, `create`, `edit` y `delete`, que refleja lo que impone la API (admin: las cuatro; manager: solo `view`).
- **`usePermissions()`** y **`<Can action="...">`**: lo que no está permitido **no se renderiza** (se oculta, no se deshabilita, como pidió el autor). Si todas las acciones de una columna están prohibidas, desaparece la columna entera.
- **Rutas**: `RequireAuth` acepta una acción requerida y redirige al listado a quien entra a mano sin permiso. Es solo experiencia de usuario: la API impone los permisos (403).
- **Candado**: una prueba con una matriz de rol por acción contra la interfaz real, que comprueba que cada botón restringido existe para quien tiene permiso y no existe en el DOM (no solo oculto con estilos) para quien no.
- Se fundió con la tarea de sesión (F5 pasa a ser "Sesión y permisos") y la tarea de eliminar (F9) revisa que todo botón restringido de la tabla, el detalle y el formulario esté dentro de `<Can>`. La regla quedó en el `CLAUDE.md`.

## Refutación o ajuste del autor

Pendiente.
