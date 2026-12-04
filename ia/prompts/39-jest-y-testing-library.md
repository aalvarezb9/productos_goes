# 39 · Jest y Testing Library en el Front (F2)

## Prompt del autor

> Sí, me parece. Empieza

(Aprobó importar `jest-dom` una sola vez en `jest.setup.ts` y usar sus comparadores, y pidió empezar la tarea F2.)

## Propuesta de la IA

- **Dependencias fijadas**: `jest` 30 y `jest-environment-jsdom` 30 (la misma línea que el backend), `@types/jest` 30, `@testing-library/react` 16, `@testing-library/dom` 10, `@testing-library/user-event` 14 y `@testing-library/jest-dom` **6.9** (la 8.x pide `vitest`).
- **Configuración**: `jest.config.mjs` con `next/jest` (compila TypeScript y JSX con el SWC de Next), alias `@/*`, `testMatch` sobre `src/**/*.spec.{ts,tsx}` y cobertura sobre `src`. Es `.mjs` y no `.ts` para no instalar `ts-node` solo para leer la configuración. Scripts `test` y `test:cov`.
- SDD: la prueba de humo (3 casos sobre la página provisional con react-bootstrap) se escribió antes de configurar y falló porque Jest no leía JSX; después pasó.
- **Comprobación temporal, no versionada**, de lo que las tareas siguientes necesitan: `user-event` con un botón de react-bootstrap, el alias `@/`, importar el layout con los estilos de Bootstrap, `Spinner` con `role="status"`, `Modal` y `Toast` con `role="alert"`, `fetch` y `localStorage`. Pasaron 9 de 10; **jsdom no trae `fetch`** y tampoco `Response`, `Request` ni `Headers`.
- **Consecuencias**, cada una con su prueba escrita primero (`src/testing/test-environment.spec.ts`): (1) `fetch` queda protegido por defecto: una prueba que no lo simula falla con "fetch no está simulado en esta prueba", una simulación no pasa a la prueba siguiente; (2) `localStorage` y `sessionStorage` se vacían entre pruebas; (3) un entorno de Jest propio (`jest.environment.mjs`) expone las clases `Response`, `Request` y `Headers` reales de Node, para construir respuestas de verdad en las pruebas del cliente HTTP, sin objetos a medias ni `as unknown as`.
- **Verificación**: 9 pruebas, `typecheck`, `lint` y `build` en verde.

**Incidencia sin resolver.** El lint salió con código 1 en dos ocasiones al principio, y en ambas el comando venía de ejecutar Jest, el build o `prettier` justo antes. No se pudo reproducir: 15 ciclos seguidos de `typecheck` → `test` → `build` → `lint` pasaron sin error, y al volver a ejecutarlo a mano el lint pasó. No se encontró una causa que se pueda afirmar. Hipótesis sin comprobar: el repositorio vive dentro de OneDrive, que puede bloquear un archivo un instante mientras lo sincroniza. Conviene vigilarlo cuando haya integración continua.

## Refutación o ajuste del autor

Pendiente.
