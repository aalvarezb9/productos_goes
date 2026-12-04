# 17 · Entidades y migración inicial (B2)

## Prompt del autor

> Empieza y sube el commit pendiente

(Respuesta a la propuesta de hacer `feat(db): crear entidades y migración inicial` y de subir `0efc536`, que se subió antes de empezar.)

## Propuesta de la IA

- Cinco entidades compuestas con los mixins: `Category` (`WithCode` con llave primaria), `Subcategory` (`WithCode` + `WithId`, `UNIQUE(category_code, code)`), `Product` (`WithAudit` + `WithId`, `upc_code` `BIGINT UNIQUE`, descripción opcional, índice en la FK), `User` (rol como enum de PostgreSQL, contraseña legible) y `LoadReject` (`row_number` único para que la carga sea idempotente).
- Llaves foráneas con `ON DELETE RESTRICT`.
- **Propuesta adicional:** `CHECK (code = upper(code))` en categorías y subcategorías, para que la regla "`a` y `A` son lo mismo" la garantice la base y no solo la carga. El autor no objetó y pidió empezar.
- La migración (`InitialSchema`) se generó con `migration:generate`, sin escribir SQL a mano, y se revisó antes de ejecutarla.
- SDD: los tests de esquema se escribieron primero y fallaron por la causa esperada. Corren contra PostgreSQL real con `pnpm test:db`, en una base temporal que se crea y se elimina sola, sin tocar `productos_upc`. `pnpm test` sigue sin necesitar base de datos.
- Cubren: las cinco tablas, la navegación Categoría ↔ SubCategoría ↔ Producto, FK y `RESTRICT`, `upcCode` único y guardado como `bigint` sin perder los 12 dígitos, descripción opcional, fechas en UTC, subcategoría única por categoría (y repetible en otra categoría), códigos en mayúsculas, usuarios (único, contraseña legible, solo `admin` y `manager`), filas rechazadas únicas, índice de la FK y reversibilidad de la migración.
- Verificación: 18 pruebas de base real, `typecheck`, 48 pruebas unitarias, lint y build en verde; `migration:run`, `migration:revert` y `migration:run` de nuevo funcionan sobre la base de desarrollo, que queda con la migración aplicada.

## Refutación o ajuste del autor

Pendiente.
