# 46 · Formulario de productos en una modal (F9)

## Prompts del autor

> Sí, me parece bien. Lo que considero es que crear y editar se puede hacer en esa misma página dentro de una modal

(Aprobó `PUT` para editar y cambió el diseño: crear y editar dentro de una modal en la misma página, en lugar de las rutas `/products/new` y `/products/[id]/edit`.)

Durante la tarea:

> estás tardando mucho

(Lo atendí acortando la verificación: la prueba de mutación pasó a ejecutar solo los specs afectados en lugar de la suite completa por cada fallo, y la comprobación en el navegador se hizo en pocas llamadas.)

## Propuesta de la IA

- `api/catalog.ts` (`listCategories`, `listSubcategories`), `createProduct` y `updateProduct` (`PUT`) en `api/products.ts`, el hook `useSubcategories` con un `Map<categoryCode, Subcategory[]>`, y dos componentes en sus carpetas: `ProductForm` (campos, validación con `zod`, envío) y `ProductFormModal` (la ventana, con "Nuevo producto" o "Editar producto"). "Nuevo producto" y "Editar" del listado, y "Editar" del detalle, van dentro de `<Can>` y abren la modal; al guardar se cierra y la pantalla se recarga.
- Reglas del formulario como las de la API: tres obligatorios, UPC de 12 dígitos, máximos de 255 y 100, fechas UTC validadas con el calendario, duplicado con un `Set` (y el UPC propio no cuenta al editar), el 409 como error del campo y como toast, y la auditoría prellenada. La subcategoría depende de la categoría; cada categoría se consulta una vez; una respuesta tardía no pisa a la actual.
- Al cambiar el diseño se actualizaron las especificaciones que dejaban de tener sentido (HU-04.3c, T2.3, CU-F04.2, las rutas del `README` de specs, el plan y `CLAUDE.md`) y se añadieron HU-02.11 a HU-02.11d para la modal.
- SDD y solo pruebas de pantallas y componentes: specs de `ProductForm` (el grande), `ProductFormModal` y ampliaciones de `ProductsTable` y `ProductDetail`. Resultado: 484 pruebas, `typecheck`, `lint` y `build` en verde.
- **Prueba de mutación (13 fallos).** Todos rompen pruebas. Dos matices: un mutante sobrevivió y resultó ser un hueco real de las pruebas (la respuesta de una categoría llegaba mientras otra seguía en curso, y mi test las liberaba juntas); se corrigió el test forzando el orden, y entonces el mutante murió. Otro era equivalente (quitar la comprobación del `Map`, porque el conjunto de pedidos en curso ya lo impide) y lo sustituí por uno real.
- **`typecheck` encontró 3 errores de tipos que Jest no ve** (el esquema dejaba la entrada como `unknown`); también los rechazaba `next build`.

**En un navegador real, con la API y la base de datos:** la modal se abre; las 5 categorías y sus subcategorías son las reales; cambiar de categoría limpia la subcategoría; la fecha y el usuario salen prellenados; crear un producto lo añade (112 filas) con el toast "Producto creado"; un UPC repetido se detecta sin enviar ninguna petición; editar hace `PUT /products/558`, conserva la fecha de alta y muestra "Producto actualizado"; y la API real responde el 409 con el texto que muestra el formulario. Borré después el producto de prueba y la base quedó en sus 111 productos originales.

**Incidencia abierta (lint intermitente de F2 a F4):** no volvió a aparecer.

## Refutación o ajuste del autor

Pendiente.
