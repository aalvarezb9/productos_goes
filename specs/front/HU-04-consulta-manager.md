# HU-04 · Consulta de productos, rol manager (Front)

Criterios de Front de [HU-04](../HU-04-consulta-manager.md). Aplica el requisito transversal [T2](transversales.md): lo que no se puede hacer se oculta.

## Casos de uso

### CU-F04.1 Revisar el catálogo como manager
- **Actor:** manager.
- **Flujo:** inicia sesión y entra a `/products`; abre el detalle de un producto.
- **Resultado:** ve el mismo listado y detalle que el admin, sin ninguna opción de modificar.

### CU-F04.2 Intentar entrar a una pantalla de edición
- **Actor:** manager.
- **Flujo:** escribe a mano `/products/new` o la ruta de edición de un producto.
- **Resultado:** se le lleva al listado.

## Criterios de aceptación

**HU-04.1** Dado que inicié sesión con el rol `manager`, cuando abro la pantalla de productos, entonces veo el listado con "Descripción", "UPC", "Categoría", "Subcategoría", "Fecha de alta" y "Última modificación".

**HU-04.2** Dado un producto existente, cuando consulto su detalle como manager, entonces veo toda su información.

**HU-04.3** Dado que estoy en la pantalla de productos como manager, cuando reviso las opciones disponibles, entonces **no veo** las opciones de crear, editar ni eliminar: no existen en la página el botón "Nuevo producto" ni las acciones "Editar" y "Eliminar". La columna "Acciones" se queda, porque "Ver" lo puede hacer cualquier rol, y es lo único que contiene.

**HU-04.3b** Dado el detalle de un producto como manager, entonces no hay botones "Editar" ni "Eliminar".

**HU-04.3c** Dado un manager que entra a mano a `/products/new` o a `/products/:id/edit`, entonces se le redirige al listado, sin llegar a ver el formulario.

**HU-04.3d** Dado el mismo producto, cuando lo ve un admin, entonces sí aparecen "Nuevo producto", "Editar" y "Eliminar" junto a "Ver" (la misma pantalla, distinta según el rol).

**HU-04.4** Dado un manager, entonces la API sigue siendo la que impone los permisos: aunque el Front mostrara una acción por error, un intento de crear, editar o eliminar recibiría un 403, que se muestra en un toast.

## Definición de terminado

- Pantallas de listado y detalle accesibles con el rol manager.
- Los permisos viven en una tabla central (`Map<Role, Set<Action>>`), se leen con `usePermissions()` y se aplican con `<Can>`; no hay ningún `if (role === 'admin')` suelto en las pantallas.

## Pruebas asociadas

- Matriz completa de acciones por rol contra la interfaz real: cada botón restringido existe para quien tiene permiso y no existe en el DOM para quien no.
- Listado y detalle como manager: sin acciones de escritura.
- Redirección de las rutas de creación y edición.
