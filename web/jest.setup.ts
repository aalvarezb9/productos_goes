// Añade los comparadores de interfaz (toBeInTheDocument, toBeVisible,
// toHaveAccessibleName, toBeDisabled…) a todas las pruebas.
import '@testing-library/jest-dom';
import { resetClient } from '@/api/client';
import { resetRequestTracker } from '@/api/request-tracker';
import { resetNotifications } from '@/notifications/notification-store';
import { resetRouterMock } from '@/testing/mock-next-navigation';

// Fuera de Next no hay un router montado: las pruebas usan uno simulado.
jest.mock('next/navigation', () =>
  jest.requireActual('./src/testing/mock-next-navigation'),
);

// Las variables públicas que el Front lee en tiempo de ejecución.
process.env.NEXT_PUBLIC_API_URL = 'http://api.test';
process.env.NEXT_PUBLIC_JWT_SECRET = 'test-secret';

beforeEach(() => {
  // jsdom no trae `fetch`. Hasta que una prueba lo simule, cualquier llamada
  // falla con un mensaje claro en lugar de intentar salir a la red.
  global.fetch = jest
    .fn()
    .mockRejectedValue(new Error('fetch no está simulado en esta prueba'));
});

afterEach(() => {
  // Nada de lo que una prueba guarde en el navegador pasa a la siguiente.
  window.localStorage.clear();
  window.sessionStorage.clear();

  // El contador de peticiones y las notificaciones son globales: una petición
  // sin terminar o un toast sin cerrar de una prueba aparecerían en todas las
  // siguientes.
  resetRequestTracker();
  resetNotifications();
  resetClient();
  resetRouterMock();
});
