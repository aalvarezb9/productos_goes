# HU-02 · Gestión de productos (CRUD)

Prioridad: Must · Ámbito: backend (los criterios del Front se listan al final)

## Historia

Como administrador del catálogo, quiero consultar, registrar, editar y eliminar productos desde una pantalla, para mantener el catálogo actualizado y confiable.

## Casos de uso

### CU-02.1 Listar productos
- **Actores:** admin, manager.
- **Flujo:** `GET /products` con token válido.
- **Resultado:** todos los productos con su categoría y subcategoría.

### CU-02.2 Consultar el detalle de un producto
- **Actores:** admin, manager.
- **Flujo:** `GET /products/:id`.
- **Resultado:** el producto completo, o 404 si no existe.

### CU-02.3 Registrar un producto
- **Actor:** admin.
- **Flujo:** `POST /products` con los datos del producto y el token en el body.
- **Resultado:** el producto creado (201), o 400, 409 según corresponda.

### CU-02.4 Editar un producto
- **Actor:** admin.
- **Flujo:** `PUT` o `PATCH /products/:id` con los datos y el token en el body.
- **Resultado:** el producto actualizado, 400, 404 o 409.

### CU-02.5 Eliminar un producto
- **Actor:** admin.
- **Flujo:** `GET /products/:id/delete` (se invoca desde un enlace de la tabla).
- **Resultado:** el producto deja de existir, o 404.

### CU-02.6 Consultar categorías y subcategorías
- **Actores:** admin, manager.
- **Flujo:** `GET /categories` y `GET /categories/:categoryCode/subcategories`.
- **Resultado:** las listas para llenar los formularios.

## Criterios de aceptación

**HU-02.1** Dado un token válido, cuando hago `GET /products`, entonces recibo `{ status: 200, data: [...] }` con todos los productos y, por cada uno, `upcDescription`, `upcCode`, `categoryCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy`, con las fechas en UTC ISO 8601 y el `upcCode` con 12 dígitos. El listado se obtiene con una sola consulta con `JOIN`, sin una consulta por producto.

**HU-02.2** Dado un producto existente, cuando consulto `GET /products/:id`, entonces recibo `{ status: 200, data: { ... } }` con toda su información.

**HU-02.3** Dado un `id` que no existe, cuando consulto, edito o elimino ese producto, entonces recibo 404 con un mensaje claro de que no existe.

**HU-02.4** Dado un producto, cuando intento crear o editar sin `upcCode`, `categoryCode` o `subCategoryCode`, entonces recibo 400 y el mensaje indica qué campo es obligatorio. `upcCode` debe ser un texto de 12 dígitos numéricos.

**HU-02.5** Dado un `upcCode` que ya existe, cuando intento crear un producto con ese código (o editar otro para que lo use), entonces recibo 409 y el mensaje informa que el código ya existe. La unicidad la garantiza el índice `UNIQUE` y no una consulta previa.

**HU-02.6** Dada una `subCategoryCode` que no pertenece a la `categoryCode` indicada (o que no existe), cuando intento crear o editar, entonces recibo 400 con un mensaje que lo explica, y no se guarda nada.

**HU-02.7** Dado un producto nuevo o editado, cuando lo guardo, entonces el cuerpo incluye `dateAdded`, `addedBy`, `updatedDate` y `modifiedBy` y se registran tal como llegan. Una fecha que no esté en formato UTC ISO 8601 se rechaza con 400.

**HU-02.8** Dado un producto existente, cuando hago `GET /products/:id/delete` como admin, entonces recibo `{ status: 200, data: null }` y una consulta posterior de ese `id` devuelve 404.

**HU-02.9** Dado un producto que creo, edito o elimino, cuando se envía la petición, entonces el token se acepta en el campo `token` del body en `POST`, `PUT` y `PATCH`, y en `Authorization: Bearer` en los `GET`. Los DTOs de crear y editar declaran el campo `token` para que el `ValidationPipe` no lo rechace, y no se guarda en el producto. *Desviación: el borrado es un GET, que no tiene body, así que usa `Authorization: Bearer`.*

**HU-02.10** Dado un error inesperado en la API, cuando ocurre, entonces la respuesta es `{ status: 500, data: null, message, detail }` con el mensaje técnico completo y el detalle (traza y, si existe, el detalle del driver de base de datos). Si lo lanzado no es un `Error`, la respuesta es `{ status: 500, data: null, message: "Error desconocido" }` y la API sigue respondiendo. *Desviación parcial: ver [README](README.md).*

**HU-02.11** Dado un token válido, cuando hago `GET /categories`, entonces recibo la lista de categorías; y con `GET /categories/:categoryCode/subcategories`, las subcategorías de esa categoría, o 404 si la categoría no existe.

## Definición de terminado

- Endpoints REST de productos funcionando y protegidos por la autenticación (HU-03) y los roles (HU-04).
- Fechas en formato UTC ISO 8601.
- Cada endpoint documentado en Swagger.
- Un solo `JOIN` para el listado; sin N+1.

## Criterios solo de Front (se especifican con esa parte)

Tabla con los campos pedidos (criterio 1), formulario con validación en el cliente (4), aviso rápido de `upcCode` duplicado contra el listado completo (5), listas de categoría y subcategoría con valores existentes (6), confirmación y listado actualizado tras guardar (7), confirmación antes de eliminar (8), y envío del token en el body (9).

## Pruebas asociadas

- Listado y detalle con la forma `{ status, data }`; `data` arreglo en el listado y objeto en el detalle.
- 404, 400 (por cada campo obligatorio), 409, subcategoría ajena a la categoría.
- Fechas inválidas rechazadas.
- Token en el body para escritura y en `Authorization` para lectura y borrado.
