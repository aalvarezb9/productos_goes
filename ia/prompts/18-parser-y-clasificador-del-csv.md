# 18 · Parser y clasificador del CSV (B3)

## Prompt del autor

> Sí, detecta el duplicado con un Set. Comienza

(Respuesta a la propuesta de hacer `feat(load): parsear y clasificar filas del CSV` y de detectar duplicados con un `Set` en memoria.)

## Propuesta de la IA

- `parseCsv`: lector de CSV que respeta comas dentro de comillas, comillas escapadas, saltos de línea dentro de comillas y finales LF o CRLF, y conserva la línea de origen y el texto original de cada registro.
- `classifyCsv`: clasifica cada fila como `valid`, `normalized` (con la lista de cambios) o `rejected` (con línea original y motivo), en una unión discriminada tipada. Reglas: columnas, campos obligatorios, `UpcCode` de 12 dígitos, fechas ISO o `dd/MM/yyyy HH:mm` (asumida UTC) con validación de calendario, códigos en mayúsculas, columna sobrante unida a la descripción, subcategoría que pertenece a una sola categoría, y duplicados.
- **Duplicados.** El autor pidió un `Set`. Se usó un `Map` indexado por `UpcCode`: la detección es igual de O(1), pero el mensaje de rechazo necesita la línea de la primera aparición y distinguir "duplicado exacto" de "UpcCode repetido", y un `Set` no guarda esa información. Siempre se conserva la primera aparición, y una fila rechazada por otro motivo no cuenta como aparición.
- **Subcategoría en dos categorías (línea 81).** Se rechazan las filas cuya categoría no es la dominante de esa subcategoría (la que más filas tiene; en un empate, la primera). Es independiente del orden del archivo y no depende de que el código de la subcategoría lleve el prefijo de su categoría.
- SDD: los specs se escribieron primero y fallaron por la causa esperada: 8 del parser, y los del clasificador sobre el CSV real (un test por cada línea de las tablas de la especificación) más casos mínimos.
- Verificación: `typecheck`, 87 pruebas Jest, lint y build en verde.

**Hallazgo al implementar.** El clasificador rechazó una fila más de las esperadas: la línea 101 trae `DateAdded` `2026-02-30T10:00:00Z`. El formato es ISO correcto, por eso el análisis previo, que solo comprobaba el formato, no la vio; pero el 30 de febrero no existe y no hay una corrección inequívoca. Con la regla del autor (lo que no pasa las validaciones se aparta), se rechaza. Los totales pasan a **111 productos y 9 rechazadas** (111 + 9 = 120); las categorías (5) y subcategorías (17) no cambian. Se actualizaron las especificaciones, el `CLAUDE.md` y el plan.

## Refutación o ajuste del autor

Pendiente.
