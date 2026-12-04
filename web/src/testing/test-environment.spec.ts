import { getPendingCount, track } from '@/api/request-tracker';
import { getNotifications, notify } from '@/notifications/notification-store';

describe('entorno de pruebas (jest.setup.ts)', () => {
  describe('fetch', () => {
    it('una prueba que no lo simula falla con un mensaje claro, sin salir a la red', async () => {
      await expect(fetch('http://localhost:3000/products')).rejects.toThrow(
        'fetch no está simulado en esta prueba',
      );
    });

    it('una prueba puede simularlo y la simulación no pasa a las demás', async () => {
      global.fetch = jest.fn().mockResolvedValue(new Response('{}'));

      const response = await fetch('/cualquier-cosa');

      expect(response.ok).toBe(true);
    });

    it('la prueba siguiente vuelve a encontrar el fetch protegido', async () => {
      await expect(fetch('/cualquier-cosa')).rejects.toThrow(
        'fetch no está simulado en esta prueba',
      );
    });
  });

  describe('localStorage', () => {
    it('una prueba puede guardar datos', () => {
      localStorage.setItem('upc.session', 'una-sesion');

      expect(localStorage.getItem('upc.session')).toBe('una-sesion');
    });

    it('la prueba siguiente lo encuentra vacío', () => {
      expect(localStorage.getItem('upc.session')).toBeNull();
    });
  });

  describe('contador de peticiones', () => {
    it('una prueba puede dejar una petición sin terminar', () => {
      void track(() => new Promise<void>(() => undefined));

      expect(getPendingCount()).toBe(1);
    });

    it('la prueba siguiente empieza sin peticiones en curso', () => {
      expect(getPendingCount()).toBe(0);
    });
  });

  describe('notificaciones', () => {
    it('una prueba puede dejar un toast visible', () => {
      notify.error('Se quedó sin cerrar');

      expect(getNotifications()).toHaveLength(1);
    });

    it('la prueba siguiente empieza sin toasts', () => {
      expect(getNotifications()).toEqual([]);
    });
  });

  describe('comparadores de interfaz', () => {
    it('jest-dom está disponible en todas las pruebas', () => {
      const button = document.createElement('button');
      button.disabled = true;
      document.body.appendChild(button);

      expect(button).toBeDisabled();
      expect(button).toBeInTheDocument();
    });
  });
});
