# 29 · Crear y editar productos (B5)

## Prompt del autor

> Apruebo las dos decisiones, empieza

(Respuesta a las dos decisiones planteadas antes de empezar `feat(products): crear y editar productos con validación`: que `PUT` y `PATCH` hagan un reemplazo completo, con `upcCode`, `categoryCode` y `subCategoryCode` obligatorios también al editar, y normalizar `categoryCode` y `subCategoryCode` a mayúsculas al recibirlos.)

> Veo innecesario un test por cada acción, ejemplo: product.write; si ya existe un spec para el controlador y el servicio, añade los casos de uso en esos tests. Lo mismo para los controllers y services

(Interrupción a mitad de la tarea, cuando la IA había creado `products-write.service.spec.ts`, `products-write.controller.spec.ts` y `products-write.e2e.db-spec.ts`.)

## Propuesta de la IA

- `POST /products` (201), `PUT /products/:id` y `PATCH /products/:id` (200), solo para el rol admin (`@Roles(Role.ADMIN)`), con el mismo `ProductDto` de salida. `PUT` y `PATCH` comparten la lógica y la documentación.
- **`SaveProductDto`**: `upcCode` (12 dígitos, como texto para no perder un cero inicial), `categoryCode` y `subCategoryCode` obligatorios, con un mensaje que indica qué campo falta; `upcDescription` opcional; la auditoría (`dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`) opcional, con las fechas en UTC ISO sin milisegundos y validadas con calendario (el 30 de febrero se rechaza); y `token` declarado (opcional) para que `forbidNonWhitelisted` no rechace el body del Front, sin guardarse. Los códigos se recortan y pasan a mayúsculas.
- **Servicio**: la subcategoría debe pertenecer a la categoría (400, resuelto con el índice `UNIQUE(category_code, code)`); el `upcCode` repetido lo decide el índice `UNIQUE` y se traduce a 409, así dos peticiones simultáneas con el mismo UPC no se pisan; un id inexistente es 404.
- **Decisión adicional de la IA, no consultada**: la auditoría es opcional, porque las reglas de negocio solo declaran obligatorios tres campos. Si no viene, se usa la fecha actual y el usuario autenticado; al editar se conservan `dateAdded` y `addedBy` originales. El autor puede cambiarlo si prefiere exigir los cuatro campos.
- Piezas nuevas: `@CurrentUser()` (el `{ sub, role }` que dejó el guard), `parseUtcDate` (la inversa de `formatUtcDate`, que el clasificador del CSV también reutiliza) e `isUniqueViolation`.
- **Corrección por el feedback del autor.** Los casos de uso quedaron en los specs existentes del servicio, del controlador y de la prueba con base real, y se borraron los tres archivos `products-write.*`. Quedó como regla en el `CLAUDE.md`: un spec por clase.
- SDD: los tests se escribieron primero y fallaron por la causa esperada. El servicio cubre valores guardados, token que no llega al repositorio, valores por defecto, 400, 409, 404 y error distinto de la unicidad; el controlador, HTTP con ambos guards (manager 403, validación, id inválido, token en el body y en Authorization, Swagger); la base real, la auditoría guardada tal cual, el UPC con ceros iniciales, el duplicado de la línea 24 del CSV, el de 11 dígitos rechazado y la prueba de concurrencia.
- Verificación: 311 pruebas unitarias, 99 con base real, `typecheck`, lint y build en verde. Con la API real, Swagger documenta `POST`, `PUT` y `PATCH` y un manager recibe 403 sin que cambie la base de desarrollo.

Incidencia: `emitDecoratorMetadata` con `isolatedModules` exige `import type` para una interfaz usada en un parámetro decorado (`JwtPayload`); Jest no lo detectó (no comprueba tipos) y `pnpm typecheck` sí.

## Refutación o ajuste del autor

Interrumpió para pedir un spec por clase (ver arriba).
