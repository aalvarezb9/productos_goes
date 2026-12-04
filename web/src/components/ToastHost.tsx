'use client';

import { useEffect, type JSX } from 'react';
import CloseButton from 'react-bootstrap/CloseButton';
import ToastContainer from 'react-bootstrap/ToastContainer';
import { useNotifications } from '@/hooks/useNotifications';
import {
  dismiss,
  notify,
  type NotificationKind,
} from '@/notifications/notification-store';

const UNEXPECTED_ERROR_MESSAGE = 'Ocurrió un error inesperado';

/** Por encima del spinner global (1085): un aviso nunca queda tapado. */
const TOAST_Z_INDEX = 1090;

const TITLES: Record<NotificationKind, string> = {
  success: 'Listo',
  error: 'Error',
  info: 'Aviso',
};

const BACKGROUNDS: Record<NotificationKind, string> = {
  success: 'bg-success',
  error: 'bg-danger',
  info: 'bg-info',
};

/**
 * Único contenedor de toasts de toda la aplicación, montado una sola vez en el
 * `layout`. Muestra lo que llega a `notify`; el cierre automático lo gestiona
 * el almacén.
 *
 * Cada toast se dibuja con las clases de Bootstrap y no con el componente
 * `Toast` de react-bootstrap porque este fija `aria-live="assertive"` en
 * todos, y aquí solo los errores deben interrumpir al lector de pantalla.
 */
export function ToastHost(): JSX.Element {
  const notifications = useNotifications();

  useEffect(() => {
    // Un error o una promesa rechazada que nadie capturó también sale en un toast.
    const onUnexpectedError = (): void => {
      notify.error(UNEXPECTED_ERROR_MESSAGE);
    };
    window.addEventListener('error', onUnexpectedError);
    window.addEventListener('unhandledrejection', onUnexpectedError);
    return () => {
      window.removeEventListener('error', onUnexpectedError);
      window.removeEventListener('unhandledrejection', onUnexpectedError);
    };
  }, []);

  return (
    <ToastContainer
      position="top-end"
      className="p-3 position-fixed"
      style={{ zIndex: TOAST_Z_INDEX }}
    >
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`toast show ${BACKGROUNDS[notification.kind]}`}
          role="alert"
          aria-live={notification.kind === 'error' ? 'assertive' : 'polite'}
          aria-atomic="true"
        >
          <div className="toast-header">
            <strong className="me-auto">{TITLES[notification.kind]}</strong>
            <CloseButton
              aria-label="Cerrar"
              onClick={() => dismiss(notification.id)}
            />
          </div>
          <div
            className={`toast-body ${notification.kind === 'info' ? '' : 'text-white'}`}
          >
            {notification.message}
            {notification.detail && (
              <details className="mt-2">
                <summary>Ver detalle técnico</summary>
                <pre className="mb-0 mt-1 small text-white text-wrap">
                  {notification.detail}
                </pre>
              </details>
            )}
          </div>
        </div>
      ))}
    </ToastContainer>
  );
}
