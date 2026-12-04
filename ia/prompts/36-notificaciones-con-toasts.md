# 36 · Todo error o mensaje en un toast

## Prompt del autor

> Cualquier error o mensaje muéstralo en un toast

## Propuesta de la IA

Como los dos requisitos transversales anteriores, se incorporó al plan del Front y al `CLAUDE.md`, con su tarea y sus tests, y se resuelve en un solo punto para que ninguna pantalla pueda olvidarlo. El Front todavía no tiene código, así que no se creó ningún componente.

- **Almacén externo de notificaciones** (como el contador de peticiones): al no depender de un contexto de React, lo puede llamar directamente el cliente HTTP, que notifica por sí solo todo error de la API (con el `detail` técnico en un desplegable, para soporte, HU-02.10) y todo fallo de red. Un único `ToastHost` en el `layout`, con `ToastContainer` y `Toast` de react-bootstrap, variantes `success`, `danger`, `warning` e `info`, `role="alert"` y `aria-live` asertivo para los errores.
- También salen en un toast: las confirmaciones (inicio y cierre de sesión, producto creado, actualizado y eliminado, que es la "confirmación" de HU-02.7), los errores inesperados del navegador (`error` y `unhandledrejection`) y el aviso "Revisa los campos marcados" ante un formulario inválido.
- Duración: 4 s las confirmaciones y 8 s los errores, siempre cerrables; máximo 4 visibles y sin duplicar un mensaje idéntico.
- **Candado**: ESLint prohíbe `alert(...)`, y una prueba recorre todas las funciones de la API comprobando que un 4xx, un 5xx y un fallo de red muestran un toast.
- **Interpretación a confirmar**: "cualquier error" no se aplicó a los errores de un campo concreto del formulario, que siguen además junto al campo (un toast no puede señalar cuál es y la accesibilidad lo necesita), con el toast resumen al intentar enviar.
- Nueva tarea F4 (`feat(web): agregar notificaciones con toasts`); el cliente HTTP pasa a F5 y el plan queda en doce tareas (F0 a F11).

## Refutación o ajuste del autor

Pendiente.
