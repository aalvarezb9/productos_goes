# 28 · Mapeo entidad → DTO con plainToInstance

## Prompt del autor

> Elimina el uso de la función toProductDto en `products.service.ts` y usa plainToInstance para hacer esa transformación. Añádelo como regla para eliminarlo de cualquier servicio y que no vuelva a pasar

## Propuesta de la IA

- **`ProductsService`**: se eliminó `toProductDto`; ahora usa `plainToInstance(ProductDto, entidad, TO_DTO_OPTIONS)`. Las transformaciones (UPC a 12 dígitos, fechas UTC sin milisegundos, categoría y subcategoría tomadas de la relación) pasaron al propio `ProductDto` con `@Expose()` y `@Transform()`.
- **Opciones compartidas**: `TO_DTO_OPTIONS` (`excludeExtraneousValues: true`), de modo que solo salen las propiedades marcadas con `@Expose()` y nada se filtra por accidente.
- **Detalle técnico**: dentro de `@Transform` se lee el valor original con `obj` y no con `value`, porque `value` ya viene convertido por el tipo de la propiedad (una fecha pasaría a texto con `String(date)` antes de llegar a la transformación).
- **Se aplicó a todos los servicios.** Una búsqueda mostró el mismo patrón en `CatalogService` (`.map(({ code, name }) => ({ code, name }))`); también se cambió a `plainToInstance` con `@Expose()` en `CategoryDto` y `SubcategoryDto`. `LoadService` queda exento: sus `.map` construyen valores de inserción y el resumen, no DTOs de salida. `AuthService` devuelve un objeto literal `{ accessToken }`, que no es un mapeo.
- **Regla, con candado automático.** Quedó en el `CLAUDE.md` y se aplica con ESLint (`no-restricted-syntax` en `src/**/*.service.ts`, salvo `src/load`): prohíbe funciones llamadas `toXxxDto` / `toXxxResponse` y `.map(x => ({ ... }))` en los servicios, con un mensaje que indica la alternativa. Se comprobó que antes de la regla un servicio de ejemplo con las dos formas pasaba el lint, y que después falla con dos errores, y que el código real sigue pasando.
- SDD: los tests de los DTOs se escribieron primero y fallaron por la causa esperada (instancia del DTO, solo los campos declarados, fechas como texto, UPC relleno, `null` conservado y arreglos). Los tests existentes de los servicios, los controladores y la base real no se modificaron y siguen pasando.
- Verificación: 220 pruebas unitarias, 77 con base real, `typecheck`, lint y build en verde.

## Refutación o ajuste del autor

Pendiente.
