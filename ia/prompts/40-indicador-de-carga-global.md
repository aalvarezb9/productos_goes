# 40 · Indicador de carga global (F3)

## Prompt del autor

> Sí, añade el track

(Aprobó exponer `track(promesa)` como única forma de contar una petición. Origen de la tarea: "Crea un componente de spinner para que TODA petición al backend lo muestre mientras se espera respuesta".)

## Propuesta de la IA

- `web/src/api/request-tracker.ts`: contador como almacén externo (no contexto de React, para que lo llame el cliente HTTP). Solo exporta `track`, `getPendingCount`, `subscribe` y `resetRequestTracker` (solo pruebas); `begin` y `end` son privadas. La cuenta baja siempre en un `finally`, nunca pasa de cero y los suscriptores viven en un `Set`.
- `useIsLoading()` con `useSyncExternalStore`; `GlobalSpinner` con el `Spinner` de react-bootstrap, `role="status"` y "Cargando…" oculto visualmente; montado una sola vez en `layout.tsx`.
- SDD: 4 specs escritos primero (tracker, hook, componente y layout) y fallaron por módulo inexistente. Al implementar, 3 pruebas del spinner fallaron porque el contador es global y una petición sin terminar de una prueba anterior lo mantenía activo; se escribió primero la prueba del entorno que lo exige y se añadió el reinicio en `jest.setup.ts`.
- Verificado en un navegador real con una página temporal (no versionada, ya borrada): sin spinner antes, con spinner durante (capa de 2048×1111 igual al viewport, z-index 1085, texto "Cargando…"), el botón de debajo queda tapado, desaparece al terminar, y con dos peticiones de 2 s y 5 s sigue hasta la última.
- Resultado: 39 pruebas, cobertura de `src` 97,6 %, `typecheck`, `lint` y `build` en verde. `useIsLoading.ts` línea 11 es el `getServerSnapshot`, que solo se usa en el servidor.

**Incidencias.** (1) `next dev` deja tipos en `.next/dev` que apuntan a páginas ya borradas y hacen fallar `typecheck`; basta borrar esa carpeta (está ignorada por git). (2) La incidencia del lint intermitente de la tarea F2 se repitió una vez más (exit 1 sin salida capturada) y sigue sin reproducirse, ni borrando `.next/dev` ni `.next`. Sigue abierta, sin causa afirmable.

## Refutación o ajuste del autor

Pendiente.
