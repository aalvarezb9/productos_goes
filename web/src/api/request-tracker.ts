/*
 * Contador de peticiones en curso. Es la única fuente del indicador de carga:
 * como todas las peticiones pasan por el cliente HTTP, y este las envuelve con
 * `track`, ninguna puede quedarse sin indicador.
 *
 * Es un almacén externo y no un contexto de React para que lo pueda llamar el
 * cliente HTTP, que no es un componente. Los componentes lo leen con
 * `useIsLoading()`.
 */

type Listener = () => void;

let pending = 0;
const listeners = new Set<Listener>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function begin(): void {
  pending += 1;
  notify();
}

function end(): void {
  // Nunca baja de cero, aunque se haya reiniciado con una petición pendiente.
  pending = Math.max(0, pending - 1);
  notify();
}

export function getPendingCount(): number {
  return pending;
}

/** Avisa cada vez que cambia el número de peticiones. Devuelve la función para dejar de recibir avisos. */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Cuenta la petición mientras la operación está pendiente. La cuenta sube
 * antes de ejecutar la operación y baja siempre en un `finally`: al terminar
 * bien, al fallar (error de la API o de red) o si la operación lanza antes de
 * devolver la promesa. Con peticiones simultáneas el indicador sigue activo
 * hasta que termina la última.
 *
 * Es la única forma de contar una petición: no se exponen `begin` y `end` por
 * separado, así nadie puede dejar el contador sin cerrar.
 */
export async function track<T>(operation: () => Promise<T>): Promise<T> {
  begin();
  try {
    return await operation();
  } finally {
    end();
  }
}

/** Solo para las pruebas: vuelve a cero para que una prueba no afecte a la siguiente. */
export function resetRequestTracker(): void {
  pending = 0;
  listeners.clear();
}
