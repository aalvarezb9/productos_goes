# 25 · Consulta de categorías y subcategorías (B5)

## Prompt del autor

> Apruebo

(Respuesta a las dos decisiones que planteó la IA antes de empezar `feat(catalog): consultar categorías y subcategorías`: normalizar el código de la categoría a mayúsculas antes de buscar, y devolver `{ code, name }` por categoría y `{ code, categoryCode }` por subcategoría.)

## Propuesta de la IA

- `GET /categories`: lista las categorías ordenadas por código, con `{ code, name }`. `name` es `null` hoy, porque el CSV de origen no lo trae.
- `GET /categories/:categoryCode/subcategories`: lista las subcategorías con `{ code, categoryCode }`.
  - **Normalización.** El código no distingue mayúsculas de minúsculas (`a` y `A` son lo mismo): se pasa a mayúsculas y se recorta antes de buscar, de modo que `/categories/lac/subcategories` funciona igual que `/categories/LAC/subcategories`.
  - **Una sola consulta en el caso normal.** Se buscan las subcategorías por el índice `UNIQUE(category_code, code)`; solo si no hay ninguna se comprueba, por la llave primaria, si la categoría existe. Así se distingue una categoría vacía (`[]`) de una inexistente (404 "La categoría XXX no existe").
  - Un código de más de 50 caracteres responde 400 (validado por un DTO).
- Capas: el controlador solo declara rutas, roles y Swagger y delega; el servicio concentra la normalización y el 404; el repositorio hace las consultas. Los DTOs de salida evitan exponer las entidades.
- Roles: `@Roles(Role.ADMIN, Role.MANAGER)` a nivel de controlador, para dejar explícito quién puede consultar. Los dos endpoints exigen token.
- SDD: los tests se escribieron primero y fallaron por la causa esperada: unitarios del servicio (incluido que no se consulta la existencia si ya hay subcategorías), HTTP con ambos guards y Swagger, y una prueba de punta a punta con PostgreSQL real que carga el CSV, inicia sesión con los usuarios reales y comprueba las 5 categorías y las subcategorías de cada una (17 en total), que `LAC-LEC` solo aparece bajo `LAC` y el 404.
- Verificación: 184 pruebas unitarias, 60 con base real, `typecheck`, lint y build en verde. Con la API real y la base de desarrollo: el manager lista las 5 categorías y las 3 subcategorías de `lac`, una categoría inexistente da 404 y sin token da 401.

Incidencia del proceso: el primer comando que creaba los archivos falló al analizarse en el shell y no ejecutó nada; se rehízo con la herramienta de escritura de archivos y se comprobó el estado antes de continuar.

## Refutación o ajuste del autor

Pendiente.
