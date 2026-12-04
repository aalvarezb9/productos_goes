# 42 · Cliente HTTP tipado (F5)

## Prompt del autor

> Apruebo

(Aprobó la propuesta de F5 y, con ella, que el cliente no decida nada sobre la sesión: lanza `ApiError` y expone un gancho `onUnauthorized` que registra `AuthProvider` en F6, invocado solo en rutas que no son el login.)

## Propuesta de la IA

- `web/src/api/client.ts`: `request<T>(path, { method, query, body, auth })`. `X-Jwt-Secret` en todas las peticiones; token en `Authorization: Bearer` en los GET (incluido el borrado) y en el campo `token` del cuerpo en POST, PUT y PATCH; respuesta desenvuelta si trae `{ status, data }` y directa si no (login); todo envuelto en `track()`.
- `errors.ts` (`ApiError` con `status`, `message` y `detail`; estado 0 para fallo de red) y `types.ts` (`ApiSuccess<T>`, `ApiFailure`). Todo error se notifica desde el cliente con `notify.error(message, detail)`, y los fallos de red con "No se pudo conectar con el servidor".
- Ayudantes tipados para simular `fetch` en `src/testing/mock-fetch.ts` (sin `any` ni dependencias), con sus variables públicas definidas y el cliente reiniciado entre pruebas en `jest.setup.ts`.
- ESLint: `fetch` y `alert` prohibidos como global y como `window.`, `globalThis.` y `self.`, salvo en el cliente, los specs y `src/testing`.
- SDD: 62 pruebas nuevas escritas primero (58 del cliente, 4 de `ApiError`) más 3 en el spec del entorno; fallaron por módulo inexistente. Resultado: 162 pruebas, cobertura de `src` 99,0 %, `client.ts` y `errors.ts` al 100 %; `typecheck`, `lint` y `build` en verde.
- **Prueba de mutación manual:** al pasar todo a la primera, introduje 3 fallos en el cliente y comprobé que cada uno rompe pruebas (1, 3 y 1), y restauré el archivo.

**Un error de lint real, encontrado esta vez porque capturé la salida.** `String(input)` sobre un `RequestInfo | URL` en `mock-fetch.ts` daba `no-base-to-string`; lo corregí tratando cada caso.

**Sobre la incidencia abierta del lint intermitente (F2 a F4).** Esta vez el fallo fue real y reproducible, lo que no explica los anteriores, que pasaban al repetir el comando y no dejaban mensaje. Sigue sin causa afirmable para aquellos.

## Refutación o ajuste del autor

Pendiente.
