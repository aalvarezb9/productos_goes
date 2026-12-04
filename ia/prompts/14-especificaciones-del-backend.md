# 14 · Especificaciones del backend (B1)

## Prompt del autor

> Sí, agrega los specs con los casos de uso

(Respuesta a la propuesta de la IA de hacer `docs(specs): agregar especificaciones del backend`.)

## Propuesta de la IA

Carpeta `specs/` con un archivo por historia (HU-01 a HU-04, HU-E1 y HU-E2) más un `README.md` de convenciones. Cada historia incluye casos de uso (actor, flujo, resultado) y criterios en formato Dado / Cuando / Entonces con identificadores `HU-xx.n`, la definición de terminado, las desviaciones respecto al PDF y las pruebas asociadas. Los criterios que solo aplican al Front se listan al final de cada historia y se especifican con esa parte. HU-E3 es solo de Front.

Decisiones de diseño que quedaron escritas:
- Totales verificables de la carga: 112 productos, 5 categorías, 17 subcategorías y 8 filas rechazadas (112 + 8 = 120), con la tabla línea por línea de lo que se normaliza y de lo que se aparta.
- `upcCode` se expone como texto de 12 dígitos; `upcDescription` es opcional (el PDF solo declara obligatorios tres campos).
- Subcategoría ajena a la categoría: 400; falta de `X-Jwt-Secret`: 400; `/health` con la base caída: 503.
- Desviaciones del PDF consolidadas en `specs/README.md`: filas apartadas en la carga, envoltura de respuestas, "Error desconocido" para lo lanzado que no es un `Error` y token en `Authorization` para el borrado.

**Hallazgo durante la tarea:** al calcular los totales apareció una fila que el análisis inicial del CSV no había detectado. La línea 62 trae la categoría `lac` y la subcategoría `lac-yog` en minúsculas, y sin normalizar generaría una categoría y una subcategoría duplicadas. Se propone pasarlas a mayúsculas, igual que el `trim` de la línea 54, porque coinciden con códigos existentes. Se actualizó el `CLAUDE.md` y la tabla del plan del backend.

## Refutación o ajuste del autor

Confirmó la normalización de la línea 62 y aclaró el criterio: el objetivo de poblar los datos es normalizar para que `a` y `A` sean lo mismo. Se generalizó como regla (códigos de categoría y subcategoría sin distinguir mayúsculas y guardados en mayúsculas) en `specs/HU-01-carga-inicial.md` y en el `CLAUDE.md`. Aprobó el commit.
