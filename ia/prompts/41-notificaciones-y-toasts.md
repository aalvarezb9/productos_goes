# 41 · Notificaciones y toasts (F4)

## Prompt del autor

> Todos se cierran a los 4 segundos

(Respuesta a mi propuesta de cerrar a los 4 s las confirmaciones y dejar los errores hasta que el usuario los cierre. Origen de la tarea: "Cualquier error o mensaje muéstralo en un toast".)

## Propuesta de la IA

- `web/src/notifications/notification-store.ts`: almacén externo con `notify.success|error|info`, `dismiss`, `getNotifications`, `subscribe` y `resetNotifications` (solo pruebas). Un `Map` por id conserva el orden de llegada; un índice por contenido detecta un mensaje repetido en O(1) y solo renueva su plazo; al llegar la quinta sale la más antigua. Los plazos (`setTimeout`, 4 s para todos) viven en el almacén.
- `useNotifications()` con `useSyncExternalStore` y `ToastHost` montado una sola vez en el `layout`; además escucha `error` y `unhandledrejection` de la ventana y muestra "Ocurrió un error inesperado" (T3.5), y deja de escuchar al desmontar. Los errores con `detail` llevan un `<details>` "Ver detalle técnico" plegado.
- SDD: 5 specs escritos primero (almacén, hook, `ToastHost`, `layout` y entorno) y fallaron por módulo inexistente. Revisé yo mismo dos de mis pruebas antes de implementar porque no probaban nada (una forzaba `details.open = true` a mano y otra buscaba letras sueltas en el texto).
- **Hallazgo:** el componente `Toast` de react-bootstrap fija `aria-live="assertive"` después de las propiedades recibidas y dibuja un `div` fijo. Mi primer arreglo, la propiedad `as`, no tenía ningún efecto y la prueba lo delató. Solución: toast con las clases de Bootstrap y el `CloseButton` de react-bootstrap, lo que permite el `aria-live` cortés para lo que no es un error (decisión 58).
- Resultado: 97 pruebas, cobertura de `src` 98,5 %, `typecheck` y `build` en verde. Sin cubrir: el `getServerSnapshot` de `useNotifications` (solo servidor) y una rama defensiva del almacén que no se puede alcanzar.

**Consecuencia de la decisión 57 que dejo a la vista.** Con cierre a los 4 s para todos, el detalle técnico de un error inesperado desaparece con el toast: da tiempo a ver el mensaje, pero poco a abrir el desplegable y leerlo. No lo cambié porque el autor fijó el criterio. Si en el futuro hace falta, la salida menos intrusiva es pausar el plazo mientras el ratón o el foco están sobre el toast, manteniendo los 4 s.

**Incidencia abierta.** El lint intermitente de F2 y F3 apareció otras tres veces (salida 1 sin mensaje, a veces dos seguidas) y de nuevo no se pudo reproducir: unos 20 ciclos más de `prettier` → `test` → `typecheck` → `lint` con la salida capturada pasaron sin error, con y sin `>/dev/null`. El código pasa el lint en cuanto se repite. Sigue sin causa afirmable.

## Refutación o ajuste del autor

Pendiente.
