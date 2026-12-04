# HU-E3 · Selección dependiente Categoría → SubCategoría

Prioridad: Extra (obligatoria en este proyecto) · Ámbito: Front.

## Historia

Como administrador del catálogo, quiero que al elegir una Categoría solo se muestren sus SubCategorías, para evitar errores de clasificación.

## Casos de uso

### CU-E3.1 Elegir la clasificación de un producto
- **Actor:** admin.
- **Flujo:** en el formulario abre la lista "Categoría", elige una, y abre la lista "Subcategoría".
- **Resultado:** solo ve las subcategorías de esa categoría.

### CU-E3.2 Cambiar de categoría
- **Actor:** admin.
- **Flujo:** con una categoría y una subcategoría elegidas, cambia la categoría.
- **Resultado:** la subcategoría anterior se limpia y se cargan las de la nueva categoría.

## Criterios de aceptación

**HU-E3.1** Dado el formulario, cuando se abre, entonces la lista "Categoría" se carga con las categorías existentes (`GET /categories`) y la lista "Subcategoría" está desactivada, sin opciones, hasta que se elija una categoría.

**HU-E3.2** Dado el formulario, cuando elijo una categoría, entonces se piden sus subcategorías (`GET /categories/:categoryCode/subcategories`) y la lista "Subcategoría" muestra solo esas.

**HU-E3.3** Dada una categoría y una subcategoría elegidas, cuando cambio la categoría, entonces las subcategorías se recargan con las de la nueva categoría **y se limpia la selección anterior**: la subcategoría vuelve a quedar sin elegir y vuelve a ser obligatoria.

**HU-E3.4** Dado que cambio a una categoría cuyas subcategorías ya había pedido, entonces no se vuelve a pedir: se usan las que ya estaban guardadas en un `Map<categoryCode, Subcategory[]>`. Cada categoría se consulta una sola vez.

**HU-E3.5** Dado el formulario de edición, entonces se prellenan la categoría y la subcategoría del producto, y la lista de subcategorías ya contiene las de esa categoría (con la del producto elegida).

**HU-E3.6** Dado el formulario, entonces es imposible elegir una combinación de categoría y subcategoría que no corresponda: la lista de subcategorías solo contiene las de la categoría elegida. (La API también lo rechaza con 400.)

**HU-E3.7** Dada una categoría sin subcategorías, entonces la lista "Subcategoría" queda vacía y se indica que no hay subcategorías para elegir.

**HU-E3.8** Dado un fallo al pedir las categorías o las subcategorías, entonces se muestra el toast con el error y el formulario permanece usable.

**HU-E3.9** Dada una respuesta tardía de una categoría anterior (el usuario cambió de categoría antes de que llegara), entonces se descarta y no pisa las subcategorías de la categoría actual.

## Definición de terminado

- Selección dependiente funcionando, con los valores que vienen de la API.
- Las subcategorías ya pedidas se guardan en un `Map` y no se vuelven a pedir.

## Pruebas asociadas

- Subcategoría desactivada sin categoría; se llenan al elegir; se limpian al cambiar.
- Caché por categoría: cada una se pide una sola vez.
- Prellenado en la edición.
- Respuestas tardías y errores.
