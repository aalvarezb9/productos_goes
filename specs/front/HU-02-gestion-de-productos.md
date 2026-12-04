# HU-02 · Gestión de productos (Front)

Criterios de Front de [HU-02](../HU-02-gestion-de-productos.md): tabla, detalle, formulario con validación, duplicados, auditoría, confirmaciones y eliminar. Aplican además los requisitos [transversales](transversales.md): indicador de carga, permisos y toasts.

## Casos de uso

### CU-F02.1 Ver el listado
- **Actores:** admin, manager.
- **Flujo:** entra a `/products`.
- **Resultado:** una tabla con todos los productos.

### CU-F02.2 Ver el detalle
- **Actores:** admin, manager.
- **Flujo:** pulsa "Ver" en una fila.
- **Resultado:** toda la información del producto.

### CU-F02.3 Registrar un producto
- **Actor:** admin.
- **Flujo:** pulsa "Nuevo producto", completa el formulario y pulsa "Guardar".
- **Resultado:** el producto queda creado, ve un toast "Producto creado" y vuelve al listado actualizado.

### CU-F02.4 Editar un producto
- **Actor:** admin.
- **Flujo:** pulsa "Editar" en una fila, cambia datos y pulsa "Guardar".
- **Resultado:** toast "Producto actualizado" y listado actualizado.

### CU-F02.5 Eliminar un producto
- **Actor:** admin.
- **Flujo:** pulsa "Eliminar" en una fila y confirma.
- **Resultado:** toast "Producto eliminado" y el producto desaparece del listado.

## Criterios de aceptación

### Listado y detalle

**HU-02.1** Dado que inicié sesión, cuando abro la pantalla de productos, entonces veo una tabla con todos los productos del catálogo, con las columnas "Descripción" (`UpcDescription`), "UPC" (`UpcCode`), "Categoría", "Subcategoría", "Fecha de alta" y "Última modificación", con las fechas tal como las devuelve la API. *Desviación: la categoría y la subcategoría se muestran como código, porque no tienen nombre.*

**HU-02.1b** Dado el listado, entonces cada fila tiene una clave estable (el `id`) y, mientras carga, se muestra el indicador de carga; si no hay productos, un mensaje de que el catálogo está vacío.

**HU-02.1c** Dado un producto sin descripción, entonces la celda muestra un guion en lugar de quedar en blanco.

**HU-02.2** Dado un producto existente, cuando consulto su detalle, entonces veo toda su información: descripción, UPC, categoría, subcategoría, fecha de alta, agregado por, fecha de modificación y modificado por.

**HU-02.3** Dado un `id` que no existe, cuando abro su detalle o su edición, entonces veo el mensaje claro de la API ("El producto N no existe") en un toast y no se muestra el formulario ni el detalle.

### Formulario: crear y editar

**HU-02.4** Dado el formulario, cuando intento guardar sin `upcCode`, `categoryCode` o `subCategoryCode`, entonces no se envía y cada campo faltante muestra "… es obligatorio" junto al campo y se muestra un toast "Revisa los campos marcados".

**HU-02.4b** Dado el campo "UPC", cuando no tiene exactamente 12 dígitos numéricos, entonces no se envía y se indica "El UPC debe tener 12 dígitos numéricos".

**HU-02.4c** Dados los campos de texto con un máximo (descripción 255, usuarios 100), cuando se excede, entonces no se envía y se indica el máximo.

**HU-02.5** Dado un `upcCode` que ya existe en el catálogo, cuando intento registrarlo, entonces no se guarda y se informa que el código ya existe. Para avisar rápido, el Front obtiene **el listado completo** de productos al abrir el formulario, lo guarda en un `Set` y revisa con `set.has(...)` antes de enviar.

**HU-02.5b** Dado el formulario de edición, entonces el UPC del propio producto no cuenta como duplicado.

**HU-02.5c** Dado un `upcCode` que otro usuario acaba de crear (que no estaba en el listado), cuando la API responde 409, entonces el campo "UPC" muestra "El upcCode … ya existe" y se muestra el toast con el mensaje de la API.

**HU-02.6** Dado el formulario, cuando selecciono Categoría y SubCategoría, entonces las elijo de listas con los valores existentes, y la subcategoría pertenece a la categoría elegida (ver [HU-E3](HU-E3-seleccion-dependiente.md)).

**HU-02.7** Dado un producto nuevo o editado, cuando lo guardo, entonces el formulario envía también `dateAdded`, `addedBy`, `updatedDate` y `modifiedBy`, tal como el usuario los ve en pantalla, y veo una confirmación (toast) con el listado actualizado.

**HU-02.7b** Dado el formulario de **creación**, entonces los cuatro campos de auditoría aparecen prellenados: las dos fechas con la fecha y hora actuales en UTC ISO sin milisegundos, y los dos usuarios con el de la sesión. Son editables.

**HU-02.7c** Dado el formulario de **edición**, entonces los campos aparecen prellenados con los del producto, salvo "Fecha de modificación" y "Modificado por", que se prellenan con la fecha actual y el usuario de la sesión.

**HU-02.7d** Dados los campos de fecha, cuando no están en UTC ISO sin milisegundos o no existen en el calendario (el 30 de febrero), entonces no se envía y se indica el formato esperado.

**HU-02.9** Dado un producto que creo o edito, cuando el Front envía la petición, entonces el token de la sesión va en el body junto con los demás campos del producto (campo `token`), y el header `X-Jwt-Secret` también.

**HU-02.9b** Dado el envío, entonces `categoryCode` y `subCategoryCode` se envían como los eligió el usuario, sin importar mayúsculas o minúsculas, porque se eligen de una lista.

**HU-02.9c** Dado el envío, cuando termina bien, entonces se vuelve al listado, que se vuelve a pedir a la API y el `Set` de UPC se actualiza. Cuando falla, el usuario permanece en el formulario con lo que escribió y no se pierde nada.

**HU-02.9d** Dado el formulario, mientras se envía, entonces no se puede enviar de nuevo (el indicador de carga bloquea la interfaz).

### Eliminar

**HU-02.8** Dado un producto en el listado, cuando lo elimino, entonces se pide confirmación con "¿Eliminar el producto {UPC}? Esta acción no se puede deshacer." y, al confirmar, desaparece del listado.

**HU-02.8b** Dado el modal de confirmación, cuando pulso "Cancelar" o lo cierro, entonces no se envía ninguna petición y el producto sigue en el listado.

**HU-02.8c** Dada la confirmación, entonces se llama a `GET /products/:id/delete` con el token en `Authorization` (es un `GET` sin body), se muestra el toast "Producto eliminado" y se vuelve a pedir el listado. *Desviación: el PDF dice que el token va en el body; un `GET` no tiene.*

**HU-02.8d** Dado un producto que ya no existe (otro usuario lo eliminó), cuando confirmo, entonces el toast muestra el 404 de la API y el listado se actualiza.

### Errores

**HU-02.10** Dado un error inesperado de la API (500), entonces el toast muestra el mensaje técnico y un desplegable "Ver detalle técnico" con el `detail`, para que soporte lo identifique rápido.

## Definición de terminado

- Pantallas de listado, detalle, formulario (crear y editar) y eliminación funcionando.
- Todo botón restringido está dentro de `<Can>` (ver [HU-04](HU-04-consulta-manager.md)).
- Todas las peticiones pasan por el cliente HTTP único y muestran el indicador de carga; todos los errores y confirmaciones salen en un toast.
- Complejidad: un `Set` de UPC para duplicados, un `Map` por `id` para detalle, edición y borrado, `useMemo` para lo derivado y `key={id}` en las filas.

## Pruebas asociadas

- Tabla: columnas, estados de carga, vacío y error, descripción vacía.
- Formulario: cada campo obligatorio, el formato del UPC, los máximos, las fechas, el duplicado con el `Set` (y excluyendo el propio al editar), el 409 de la API, el prellenado de la auditoría al crear y al editar, el cuerpo enviado con el `token`, el envío único.
- Eliminar: el modal, cancelar, confirmar, el 404.
- Una sola de estas pruebas por cada comportamiento: los casos de uso nuevos se añaden al spec del componente, no a un archivo por acción.
