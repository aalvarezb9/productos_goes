# 27 · Listar y consultar productos (B5)

## Prompt del autor

> Sí, quitalos para que se cumpla el criterio de aceptación

(Respuesta a la decisión sobre las fechas: el PDF pide `2026-01-15T14:30:00Z`, sin milisegundos, pero `Date.toISOString()` devuelve `.000Z`; se quitan los milisegundos con un formateador propio, el mismo para entrada y salida. La respuesta incluía también subir el commit pendiente `0ea6c45`, que se subió antes de empezar.)

## Propuesta de la IA

- `GET /products` y `GET /products/:id`, con `@Roles(ADMIN, MANAGER)`, `@ApiBearerAuth` y Swagger. El listado es un arreglo y el detalle un objeto, ambos en `{ status, data }`.
- Cada producto trae `id`, `upcCode`, `upcDescription`, `categoryCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy`.
- **Formateadores compartidos** en `common/utils/`: `formatUtcDate` (UTC ISO sin milisegundos) y `formatUpc` (rellena a 12 dígitos). El clasificador del CSV, que tenía una copia propia de la función de fechas, ahora usa la misma.
- **Una sola consulta.** El listado usa `find` con la relación en un `JOIN`. El detalle se escribió con el constructor de consultas porque `findOne` con relaciones ejecuta dos consultas (una de ids y otra completa); el test que cuenta las consultas contra PostgreSQL real lo detectó (esperaba 1 y recibió 2) y se corrigió el código, no el test.
- `id` validado con un DTO (`@IsInt`, mínimo 1, máximo el de un `integer` de PostgreSQL): `abc`, `0`, `-1`, `1.5` y `99999999999` responden 400 y no 500. Un id inexistente responde 404 "El producto N no existe".
- SDD: los tests se escribieron primero y fallaron por la causa esperada: formateadores, servicio, HTTP con ambos guards y Swagger, y una prueba de punta a punta con PostgreSQL real (111 productos, campos exactos, UPC de 12 dígitos, fechas sin milisegundos, orden por id, normalizaciones, descripción `null`, el manager recibe lo mismo que el admin, el detalle coincide con el listado y cada petición hace una sola consulta).
- Verificación: 210 pruebas unitarias, 77 con base real, `typecheck`, lint y build en verde.

**Hallazgo en los datos.** Un test mío estaba mal: afirmaba que el UPC `010433218194` no debía aparecer. La línea 24 del CSV es un producto legítimo con ese UPC (con cero inicial) y la línea 32 es el mismo número con el cero perdido, probablemente por Excel, para otro producto ("Pack 6"), que se rechazó correctamente. Se corrigió el test para comprobar que el producto cargado es el de la línea 24. Es además un caso real que justifica el relleno a 12 dígitos.

## Refutación o ajuste del autor

Pendiente.
