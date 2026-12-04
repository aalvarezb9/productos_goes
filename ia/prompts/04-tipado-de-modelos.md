# 04 · Tipado de modelos de datos

## Prompt del autor

> Una última regla: TODO modelo de datos debe estar tipado. Valida patrones en común en cada entidad para crear una interfaz base y extenderla donde sea necesario.

## Propuesta de la IA

Sección "Tipado de modelos de datos" en [`planes/01-plan-backend.md`](../planes/01-plan-backend.md):

- Sin `any` (`strict: true` y regla ESLint), tipos de retorno explícitos y configuración tipada.
- Patrones en común entre las entidades: clave numérica `id` (`subcategories`, `products`, `users`, `load_rejects`), campo `code` (`categories`, `subcategories`) y auditoría de origen (`products` hoy). Se traducen en `Identifiable`, `Coded` y `Auditable`.
- Cada tipo base se divide en una interfaz y una clase abstracta de TypeORM que la implementa (una interfaz no lleva decoradores), y las entidades extienden la clase que necesiten. `categories` no extiende `Identifiable` porque su llave primaria es `code`.
- Tipos compartidos fuera de las entidades: `ApiResponse<T>`, `JwtPayload`, `LoadSummary` y una unión discriminada para las filas del CSV.
- Dos tareas nuevas en el plan: tipado estricto en B1 e interfaces y entidades base en B2.

Se señaló que los patrones reales son pocos: la auditoría solo la usa `products` por ahora, y no se añadieron columnas técnicas (`created_at`, `updated_at`) a las demás tablas porque el enunciado no las pide.

## Refutación o ajuste del autor

Sin objeciones a la propuesta. Respondió además a la duda pendiente sobre el login (ver [05](05-login-fuera-de-la-envoltura.md)).
