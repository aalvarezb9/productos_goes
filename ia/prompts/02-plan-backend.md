# 02 · Plan por partes: backend primero

## Prompt del autor

> El plan hay que dividirlo en partes, vamos primero con el del backend.

## Propuesta de la IA

Plan del backend en [`planes/01-plan-backend.md`](../planes/01-plan-backend.md): alcance, dependencias, estructura de `api/src`, modelo de datos y siete bloques de tareas (entorno y esqueleto, modelo, carga, autenticación y roles, catálogo y productos, salud, cierre), cada una con sus tests primero y su commit propuesto. El Front, Docker y el cierre quedan para partes posteriores.

Antes de detallar la carga se revisó el CSV con un parser que respeta comillas y se encontró que el análisis previo tenía errores: había 4 `UpcCode` mal formados (no 6) y solo 1 fila con coma sin comillas (la línea 67 estaba bien entrecomillada). Se corrigió el `CLAUDE.md` y se añadió al plan una tabla de tratamiento por línea del CSV, con la invariante `cargados + rechazados = 120`.

## Refutación o ajuste del autor

El plan está bien, con observaciones (ver [03](03-ajustes-al-plan-backend.md)). Decisiones: TypeORM como ORM, aceptada la recomendación sobre las filas sucias del CSV y aceptado el reinicio automático con `restart: unless-stopped`.
