# 33 · Plan del Front

## Prompt del autor

> 1. Sí, esas librerías de iba a proponer para los formularios. 2. No, usa react-bootstrap para que todo sea más rápido. Arma el plan

(Respuesta a las dos decisiones planteadas por la IA antes de planificar el Front: `react-hook-form` con `zod` y Jest con Testing Library, y Tailwind con componentes propios.)

## Propuesta de la IA

Plan del Front en [`planes/02-plan-frontend.md`](../planes/02-plan-frontend.md): alcance (los criterios que el backend dejó como "solo de Front"), decisiones, dependencias con versión fijada, estructura de `web/`, convenciones transversales y doce tareas (F0 a F11), cada una con sus tests primero y su commit propuesto.

- **Decisión del autor aplicada**: `react-bootstrap` en lugar de Tailwind. Las librerías de formularios y de pruebas se aceptaron tal como se propusieron.
- **Versiones verificadas antes de planificar**, por la experiencia del backend (`pnpm add` instala la última, que no siempre es la compatible): se revisaron los `peerDependencies` de `next`, `react-bootstrap`, `@hookform/resolvers`, `@testing-library/*` y `jest`. Resultado: `@testing-library/jest-dom` 8.x es para Vitest (exige `vitest` como peer), así que con Jest se fija la 6.x; `@hookform/resolvers` 7 admite `zod` 4; `react-bootstrap` admite React 19; y Next.js 16.5 es la última estable (con la 15.5 como alternativa).
- Diseño del cliente HTTP con las reglas del PDF: `X-Jwt-Secret` en todas las peticiones, `Authorization: Bearer` en las lecturas y en el borrado (que es un GET), `token` en el body al crear y editar, y respuestas tolerantes a `{ status, data }` o al cuerpo directo.
- Sesión: el rol se lee del payload del JWT solo para decidir qué se muestra; los permisos los impone la API. El `username` se guarda del login porque el token solo lleva `sub` y `role`.
- Cuatro puntos para que el autor confirme (Next 16 o 15, campos de auditoría editables, formato de las fechas en pantalla y mocks propios de `fetch` frente a MSW).

## Refutación o ajuste del autor

Aprobó el plan junto con los siete puntos propuestos por defecto (Next.js 16, campos de auditoría prellenados y editables, fechas en UTC ISO, mocks propios de fetch, indicador de carga sin retardo, errores de campo también junto al campo y toasts de 4 s y 8 s). Añadió después tres requisitos transversales: el indicador de carga en toda petición (34), ocultar los botones sin permiso (35) y todo error o mensaje en un toast (36).
