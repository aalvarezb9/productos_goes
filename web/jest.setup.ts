// Añade los comparadores de interfaz (toBeInTheDocument, toBeVisible,
// toHaveAccessibleName, toBeDisabled…) a todas las pruebas.
import '@testing-library/jest-dom';
import { resetRequestTracker } from '@/api/request-tracker';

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

  // El contador de peticiones es global: una petición que una prueba deje sin
  // terminar mantendría activo el indicador de carga en todas las siguientes.
  resetRequestTracker();
});
