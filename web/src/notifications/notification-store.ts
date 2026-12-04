/*
 * Almacén de notificaciones: todo error o mensaje de la aplicación sale en un
 * toast a través de `notify`. Lo pueden llamar el cliente HTTP y cualquier
 * pantalla; un único `ToastHost` montado en el `layout` las muestra.
 *
 * Es un almacén externo y no un contexto de React para que lo pueda llamar
 * código que no es un componente. Los componentes lo leen con
 * `useNotifications()`.
 */

export type NotificationKind = 'success' | 'error' | 'info';

export interface AppNotification {
  readonly id: number;
  readonly kind: NotificationKind;
  readonly message: string;
  /** Detalle técnico (solo errores inesperados de la API). */
  readonly detail?: string;
}

type Listener = () => void;

/** Todas las notificaciones, errores incluidos, se cierran solas a los 4 segundos. */
export const AUTO_DISMISS_MS = 4000;
export const MAX_VISIBLE = 4;

// El Map conserva el orden de llegada: la más antigua es la primera clave.
const items = new Map<number, AppNotification>();
// Índice por contenido para detectar un mensaje repetido en O(1).
const idByContent = new Map<string, number>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const listeners = new Set<Listener>();
let nextId = 1;
// Misma referencia mientras nada cambie: lo exige useSyncExternalStore.
let snapshot: readonly AppNotification[] = [];

function contentKey(
  kind: NotificationKind,
  message: string,
  detail?: string,
): string {
  return JSON.stringify([kind, message, detail ?? null]);
}

function emit(): void {
  snapshot = Array.from(items.values());
  listeners.forEach((listener) => listener());
}

function remove(id: number): boolean {
  const item = items.get(id);
  if (!item) {
    return false;
  }
  clearTimeout(timers.get(id));
  timers.delete(id);
  items.delete(id);
  idByContent.delete(contentKey(item.kind, item.message, item.detail));
  return true;
}

function scheduleDismiss(id: number): void {
  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => dismiss(id), AUTO_DISMISS_MS),
  );
}

function publish(
  kind: NotificationKind,
  message: string,
  detail?: string,
): void {
  const key = contentKey(kind, message, detail);
  const existing = idByContent.get(key);
  if (existing !== undefined) {
    // Un mensaje idéntico a uno visible no se duplica; solo se renueva su plazo.
    scheduleDismiss(existing);
    return;
  }

  if (items.size >= MAX_VISIBLE) {
    const oldest = items.keys().next().value;
    if (oldest !== undefined) {
      remove(oldest);
    }
  }

  const id = nextId;
  nextId += 1;
  items.set(id, { id, kind, message, detail });
  idByContent.set(key, id);
  scheduleDismiss(id);
  emit();
}

export const notify = {
  success(message: string): void {
    publish('success', message);
  },
  error(message: string, detail?: string): void {
    publish('error', message, detail);
  },
  info(message: string): void {
    publish('info', message);
  },
};

export function dismiss(id: number): void {
  if (remove(id)) {
    emit();
  }
}

export function getNotifications(): readonly AppNotification[] {
  return snapshot;
}

/** Avisa cada vez que cambia la lista. Devuelve la función para dejar de recibir avisos. */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Solo para las pruebas: vacía la lista y cancela los plazos pendientes. */
export function resetNotifications(): void {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  items.clear();
  idByContent.clear();
  listeners.clear();
  snapshot = [];
}
