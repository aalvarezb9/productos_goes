# HU-04 · Consulta de productos (rol manager)

Prioridad: Must · Ámbito: backend (los criterios del Front se listan al final)

## Historia

Como manager, quiero ver los productos del catálogo, para revisar la información sin riesgo de modificarla por error.

## Casos de uso

### CU-04.1 Consultar el catálogo como manager
- **Actor:** manager.
- **Flujo:** `GET /products` y `GET /products/:id` con su token.
- **Resultado:** el mismo listado y detalle que ve el admin.

### CU-04.2 Intentar modificar el catálogo
- **Actor:** manager.
- **Flujo:** `POST /products`, `PUT` o `PATCH /products/:id`, o `GET /products/:id/delete`.
- **Resultado:** 403, y el catálogo no cambia.

## Criterios de aceptación

**HU-04.1** Dado un usuario con rol `manager`, cuando consulta `GET /products`, entonces recibe el mismo listado que el admin, con `upcDescription`, `upcCode`, categoría, subcategoría, fecha de alta y fecha de modificación.

**HU-04.2** Dado un producto existente, cuando el manager consulta su detalle, entonces ve toda su información.

**HU-04.3** Dado un usuario con rol `manager`, cuando intenta crear, editar o eliminar directamente en la API, entonces recibe 403 y no se modifica ningún dato.

**HU-04.4** Dado un manager, cuando consulta `GET /categories` y `GET /categories/:categoryCode/subcategories`, entonces recibe las listas (acceso de solo lectura).

## Definición de terminado

- Los permisos por rol se aplican en la API, no solo en el Front.
- El manager usa los mismos endpoints de consulta (`GET`) que el admin.

## Criterios solo de Front (se especifican con esa parte)

El manager no ve las opciones de crear, editar ni eliminar (criterio 3) y tiene acceso a las pantallas de listado y detalle.

## Pruebas asociadas

- Manager: `GET /products` y `GET /products/:id` devuelven 200.
- Manager: `POST`, `PUT`, `PATCH` y borrado devuelven 403 y el producto no cambia.
- Admin: las mismas operaciones de escritura devuelven 2xx.
