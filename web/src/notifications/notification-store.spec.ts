import {
  AUTO_DISMISS_MS,
  MAX_VISIBLE,
  dismiss,
  getNotifications,
  notify,
  resetNotifications,
  subscribe,
} from './notification-store';

describe('notification-store', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    resetNotifications();
    jest.useRealTimers();
  });

  it('empieza sin notificaciones', () => {
    expect(getNotifications()).toEqual([]);
  });

  describe('notify', () => {
    it('success guarda una notificación de éxito', () => {
      notify.success('Producto creado');

      expect(getNotifications()).toEqual([
        expect.objectContaining({
          kind: 'success',
          message: 'Producto creado',
        }),
      ]);
    });

    it('error guarda una notificación de error, con el detalle técnico si lo hay', () => {
      notify.error('Error interno', 'QueryFailedError: ...');

      expect(getNotifications()).toEqual([
        expect.objectContaining({
          kind: 'error',
          message: 'Error interno',
          detail: 'QueryFailedError: ...',
        }),
      ]);
    });

    it('error sin detalle no inventa uno', () => {
      notify.error('Producto 9 no existe');

      expect(getNotifications()[0].detail).toBeUndefined();
    });

    it('info guarda una notificación informativa', () => {
      notify.info('Sin cambios');

      expect(getNotifications()[0]).toMatchObject({
        kind: 'info',
        message: 'Sin cambios',
      });
    });

    it('conserva el orden de llegada y da un id distinto a cada una', () => {
      notify.success('uno');
      notify.error('dos');
      notify.info('tres');

      const list = getNotifications();
      expect(list.map((n) => n.message)).toEqual(['uno', 'dos', 'tres']);
      expect(new Set(list.map((n) => n.id)).size).toBe(3);
    });
  });

  describe('cierre automático', () => {
    it('una confirmación se cierra a los 4 segundos', () => {
      notify.success('Producto creado');

      jest.advanceTimersByTime(AUTO_DISMISS_MS - 1);
      expect(getNotifications()).toHaveLength(1);

      jest.advanceTimersByTime(1);
      expect(getNotifications()).toEqual([]);
    });

    it('un error también se cierra a los 4 segundos', () => {
      notify.error('Contraseña incorrecta');

      jest.advanceTimersByTime(AUTO_DISMISS_MS);

      expect(getNotifications()).toEqual([]);
    });

    it('el plazo es de 4 segundos', () => {
      expect(AUTO_DISMISS_MS).toBe(4000);
    });

    it('cada notificación se cierra a su propia hora', () => {
      notify.success('primera');
      jest.advanceTimersByTime(3000);
      notify.success('segunda');

      jest.advanceTimersByTime(1000);
      expect(getNotifications().map((n) => n.message)).toEqual(['segunda']);

      jest.advanceTimersByTime(3000);
      expect(getNotifications()).toEqual([]);
    });
  });

  describe('dismiss', () => {
    it('cierra solo la notificación indicada', () => {
      notify.success('uno');
      notify.success('dos');
      const [first] = getNotifications();

      dismiss(first.id);

      expect(getNotifications().map((n) => n.message)).toEqual(['dos']);
    });

    it('cerrar un id que no existe no hace nada ni avisa a nadie', () => {
      const listener = jest.fn();
      subscribe(listener);

      dismiss(12345);

      expect(listener).not.toHaveBeenCalled();
    });

    it('al cerrarla a mano ya no queda un plazo pendiente que afecte a otra igual', () => {
      notify.success('Producto creado');
      jest.advanceTimersByTime(3000);
      dismiss(getNotifications()[0].id);

      notify.success('Producto creado');
      jest.advanceTimersByTime(1500);

      expect(getNotifications()).toHaveLength(1);
    });
  });

  describe('mensajes repetidos', () => {
    it('un mensaje idéntico a uno visible no se duplica', () => {
      notify.error('No se pudo conectar con el servidor');
      notify.error('No se pudo conectar con el servidor');
      notify.error('No se pudo conectar con el servidor');

      expect(getNotifications()).toHaveLength(1);
    });

    it('el mismo texto con otro tipo es otra notificación', () => {
      notify.success('Listo');
      notify.info('Listo');

      expect(getNotifications()).toHaveLength(2);
    });

    it('el mismo mensaje con otro detalle es otra notificación', () => {
      notify.error('Error interno', 'detalle A');
      notify.error('Error interno', 'detalle B');

      expect(getNotifications()).toHaveLength(2);
    });

    it('repetirlo reinicia el plazo para que no desaparezca antes de lo esperado', () => {
      notify.error('No se pudo conectar con el servidor');
      jest.advanceTimersByTime(3000);

      notify.error('No se pudo conectar con el servidor');
      jest.advanceTimersByTime(3000);
      expect(getNotifications()).toHaveLength(1);

      jest.advanceTimersByTime(1000);
      expect(getNotifications()).toEqual([]);
    });

    it('repetirlo no avisa a los suscriptores porque no cambia nada', () => {
      notify.error('Sin conexión');
      const listener = jest.fn();
      subscribe(listener);

      notify.error('Sin conexión');

      expect(listener).not.toHaveBeenCalled();
    });

    it('tras cerrarlo, el mismo mensaje puede volver a mostrarse', () => {
      notify.success('Producto creado');
      dismiss(getNotifications()[0].id);

      notify.success('Producto creado');

      expect(getNotifications()).toHaveLength(1);
    });
  });

  describe('máximo de notificaciones visibles', () => {
    it('el máximo es de 4', () => {
      expect(MAX_VISIBLE).toBe(4);
    });

    it('al llegar la quinta, sale la más antigua', () => {
      ['a', 'b', 'c', 'd', 'e'].forEach((message) => notify.info(message));

      expect(getNotifications().map((n) => n.message)).toEqual([
        'b',
        'c',
        'd',
        'e',
      ]);
    });

    it('la que salió por falta de sitio no vuelve a cerrar nada cuando vence su plazo', () => {
      notify.info('a');
      jest.advanceTimersByTime(1000);
      ['b', 'c', 'd', 'e'].forEach((message) => notify.info(message));

      jest.advanceTimersByTime(3000);

      expect(getNotifications().map((n) => n.message)).toEqual([
        'b',
        'c',
        'd',
        'e',
      ]);
    });

    it('un mensaje repetido no empuja a ninguno fuera aunque ya haya 4', () => {
      ['a', 'b', 'c', 'd'].forEach((message) => notify.info(message));

      notify.info('d');

      expect(getNotifications().map((n) => n.message)).toEqual([
        'a',
        'b',
        'c',
        'd',
      ]);
    });
  });

  describe('subscribe y getNotifications', () => {
    it('avisa una sola vez por cada cambio, también al llegar una quinta que desaloja a otra', () => {
      ['a', 'b', 'c', 'd'].forEach((message) => notify.info(message));
      const listener = jest.fn();
      subscribe(listener);

      notify.info('e');

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('avisa cuando una notificación se cierra sola', () => {
      notify.info('a');
      const listener = jest.fn();
      subscribe(listener);

      jest.advanceTimersByTime(AUTO_DISMISS_MS);

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('deja de avisar a quien se desuscribe', () => {
      const listener = jest.fn();
      const unsubscribe = subscribe(listener);
      unsubscribe();

      notify.info('a');

      expect(listener).not.toHaveBeenCalled();
    });

    it('devuelve la misma lista mientras nada cambie, para que React no repinte', () => {
      notify.info('a');

      expect(getNotifications()).toBe(getNotifications());
    });

    it('devuelve una lista nueva cuando algo cambia', () => {
      notify.info('a');
      const before = getNotifications();

      notify.info('b');

      expect(getNotifications()).not.toBe(before);
    });
  });

  describe('resetNotifications', () => {
    it('vacía la lista y cancela los plazos pendientes', () => {
      notify.info('a');

      resetNotifications();
      notify.info('b');
      jest.advanceTimersByTime(3000);

      expect(getNotifications().map((n) => n.message)).toEqual(['b']);
    });
  });
});
