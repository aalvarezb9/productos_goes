# 01 · Plan de implementación

## Prompt del autor

> Genera un plan de implementación basado en las reglas generales y específicas de CLAUDE.md.

## Propuesta de la IA

Un único plan por fases y tareas, una tarea por commit, con Spec Driven Development (especificación, test, implementación, refactor): entorno, esqueleto, modelo de datos y carga, autenticación y roles, API de productos y catálogo, salud, Front, Docker y cierre. Señaló cuatro puntos abiertos: ORM, cómo cumplir el reinicio automático (pnpm no reinicia procesos), tratamiento de las filas sucias del CSV y confirmación de la fecha límite.

## Refutación o ajuste del autor

El plan debe dividirse en partes. Se pasó a un plan por parte, empezando por el backend (ver [02](02-plan-backend.md)). El plan único se descartó y se reemplazó por [`planes/01-plan-backend.md`](../planes/01-plan-backend.md).
