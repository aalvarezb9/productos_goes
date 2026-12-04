# 34 · Indicador de carga en toda petición

## Prompt del autor

> Crea un componente de spinner para que TODA petición al backend lo muestre mientras se espera respuesta

## Propuesta de la IA

El Front todavía no tiene código (`web/` está vacío y el plan sigue pendiente de aprobación), así que el requisito se incorporó al plan con su tarea y sus tests, en lugar de crear un componente suelto sin dónde montarlo.

- **Cómo garantizar "toda"**: un spinner por pantalla no lo garantiza, porque bastaría olvidarlo en una. Se alimenta desde el único punto por el que pasan todas las peticiones, el cliente HTTP: un contador de peticiones en curso (`request-tracker`) que sube antes de llamar a `fetch` y baja en un `finally` (también ante un error de la API, un fallo de red o una cancelación), un hook `useIsLoading()` con `useSyncExternalStore` y un único componente `GlobalSpinner` montado en el `layout`.
- El `GlobalSpinner` usa el `Spinner` de react-bootstrap sobre una capa a pantalla completa que bloquea la interfaz (evita enviar dos veces un formulario o un borrado) y es accesible (`role="status"` y un texto "Cargando…" para lectores de pantalla). Con peticiones simultáneas se mantiene hasta que termina la última.
- **Candado**: una regla de ESLint prohíbe `fetch` fuera del cliente, y una prueba recorre todas las funciones de la API comprobando que cada una activa el indicador mientras espera y lo apaga al terminar. La regla de proyecto quedó en el `CLAUDE.md`.
- Nueva tarea F3 en el plan (`feat(web): agregar indicador de carga global`), antes del cliente HTTP, que pasa a F5 y se conecta al indicador. Con las notificaciones de la tarea siguiente, el plan queda en doce tareas (F0 a F11).
- **Para confirmar**: el indicador aparece de inmediato, sin retardo mínimo, como implica "toda petición", con el posible parpadeo en respuestas muy rápidas.

## Refutación o ajuste del autor

Pendiente.
