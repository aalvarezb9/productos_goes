# HU-01 · Estructura del catálogo y carga inicial

Prioridad: Must · Ámbito: backend

## Historia

Como dueño del catálogo de productos, quiero que los productos estén organizados en Categorías y SubCategorías y que se carguen desde el archivo CSV existente, para arrancar el sistema con la información actual, ordenada y sin capturarla manualmente.

## Casos de uso

### CU-01.1 Ejecutar la carga inicial
- **Actor:** quien instala o administra el sistema.
- **Precondición:** la base de datos tiene el esquema creado por las migraciones.
- **Flujo:** ejecuta `pnpm load` o `POST /load` (sin token) → el sistema lee `data/productos.csv`, clasifica cada fila, carga en una transacción y crea los usuarios.
- **Resultado:** un resumen de lo cargado, lo normalizado y lo rechazado.

### CU-01.2 Repetir la carga
- **Actor:** el mismo.
- **Flujo:** ejecuta la carga otra vez.
- **Resultado:** ningún dato se duplica; el resumen indica 0 registros nuevos.

### CU-01.3 Revisar lo que no se pudo cargar
- **Actor:** el mismo.
- **Flujo:** lee el resumen o consulta `load_rejects`.
- **Resultado:** ve cada fila apartada con su línea, su contenido original y el motivo.

## Criterios de aceptación

**HU-01.1** Dado el modelo del catálogo, cuando consulto una Categoría, entonces puedo conocer todas sus SubCategorías; y desde una SubCategoría, todos sus productos y la Categoría a la que pertenece.

**HU-01.2** Dado un producto, cuando reviso su clasificación, entonces pertenece a una sola SubCategoría.

**HU-01.3** Dado el archivo `data/productos.csv` (120 filas), cuando ejecuto la carga inicial, entonces se cargan **111 productos**, **5 categorías** y **17 subcategorías**, y las **9 filas** que no pasan las validaciones quedan en `load_rejects`, de modo que `111 + 9 = 120`. *Desviación: el PDF pide cargar todas las filas tal como vienen.*

**HU-01.3b** Dado el mismo archivo, cuando ejecuto la carga, entonces las filas con una corrección inequívoca se cargan normalizadas y el resumen indica cada cambio. Regla general: los códigos de categoría y subcategoría se comparan sin distinguir mayúsculas de minúsculas (`a` y `A` son el mismo código) y se guardan en mayúsculas.

| Línea | Hallazgo | Normalización |
|---|---|---|
| 54 | `UpcCode` con espacios alrededor | Se aplica `trim` |
| 62 | `CategoryCode` `lac` y `SubCategoryCode` `lac-yog` en minúsculas | Se pasan a mayúsculas (`LAC`, `LAC-YOG`), códigos que ya existen |
| 106 | `DateAdded` `15/03/2026 10:00` | Se convierte a ISO UTC suponiendo UTC |
| 116 | Coma sin comillas en la descripción (10 columnas) | Se une la columna sobrante a la descripción |
| 76 | Descripción vacía | Se carga con la descripción vacía (es opcional) |

**HU-01.3c** Dado el mismo archivo, cuando ejecuto la carga, entonces las filas siguientes se apartan en `load_rejects`:

| Línea | Motivo |
|---|---|
| 11 | `UpcCode` repetido (ya cargado en la línea 10) |
| 17 | Duplicado exacto de la línea 3 |
| 32 | `UpcCode` de 11 dígitos |
| 39 | `UpcCode` en notación científica (`4.24E+11`) |
| 45 | `UpcCode` con la letra O (`32871O122691`) |
| 81 | Subcategoría `LAC-LEC` bajo una categoría distinta de la de sus demás filas |
| 86 | `CategoryCode` vacío |
| 91 | `SubCategoryCode` vacío |
| 101 | `DateAdded` `2026-02-30T10:00:00Z`: el 30 de febrero no existe y no hay una corrección inequívoca |

**HU-01.4** Dado que la carga finalizó, cuando reviso el resultado, entonces obtengo un resumen con la cantidad de categorías, subcategorías y productos cargados, el detalle de las filas normalizadas (línea, campo, valor original y valor nuevo), el detalle de las rechazadas (línea y motivo) y los usuarios creados.

**HU-01.5** Dado que la carga ya se ejecutó, cuando la ejecuto nuevamente, entonces la información no se duplica: la base mantiene 111 productos, 5 categorías, 17 subcategorías y 9 filas rechazadas, y el resumen indica 0 registros nuevos.

**HU-01.5b** Dado un producto que ya existe y fue editado desde la API, cuando ejecuto la carga de nuevo, entonces el producto se ignora y conserva sus cambios. Lo mismo ocurre con un usuario cuya contraseña se cambió. La idempotencia es por la clave única de cada tabla (`upc_code`, `username`, `code`, `(category_code, code)`, `row_number`): un conflicto se ignora (`ON CONFLICT DO NOTHING`) y nunca se pisa.

**HU-01.6** Dado que la carga terminó, entonces existen `admin@prueba.local` (rol `admin`, contraseña `Admin123!`) y `manager@prueba.local` (rol `manager`, contraseña `Manager123!`), con la contraseña legible en la base de datos, listos para iniciar sesión.

**HU-01.7** Dado un fallo a mitad de la carga, cuando termina con error, entonces la transacción se revierte y no queda ningún dato parcial.

## Definición de terminado

- Modelo creado de forma reproducible con migraciones; las relaciones Categoría → SubCategoría → Producto se respetan con llaves foráneas.
- Carga ejecutable con un comando documentado en el README (`pnpm load`) y, opcionalmente, con `POST /load` sin token.
- `upcCode` se guarda como `BIGINT`.
- Inserción por lotes: sin una consulta por fila.

## Desviaciones

- HU-01.3: 9 filas no entran en `products` y 4 se normalizan. Ver [README](README.md).

## Pruebas asociadas

- Un test por línea de las tablas de HU-01.3b y HU-01.3c.
- Idempotencia: dos cargas seguidas dan los mismos conteos.
- Invariante: cargadas + rechazadas = 120.
- Reversión ante un fallo.
