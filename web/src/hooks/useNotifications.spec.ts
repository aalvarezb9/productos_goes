import { act, renderHook } from '@testing-library/react';
import { dismiss, notify } from '@/notifications/notification-store';
import { useNotifications } from './useNotifications';

describe('useNotifications', () => {
  it('es una lista vacía cuando no hay notificaciones', () => {
    const { result } = renderHook(() => useNotifications());

    expect(result.current).toEqual([]);
  });

  it('refleja una notificación nueva en cuanto llega', () => {
    const { result } = renderHook(() => useNotifications());

    act(() => {
      notify.success('Producto creado');
    });

    expect(result.current).toEqual([
      expect.objectContaining({ kind: 'success', message: 'Producto creado' }),
    ]);
  });

  it('refleja el cierre de una notificación', () => {
    const { result } = renderHook(() => useNotifications());
    act(() => {
      notify.success('Producto creado');
    });

    act(() => {
      dismiss(result.current[0].id);
    });

    expect(result.current).toEqual([]);
  });

  it('muestra las que ya estaban cuando se monta', () => {
    notify.error('Ya estaba');

    const { result } = renderHook(() => useNotifications());

    expect(result.current.map((n) => n.message)).toEqual(['Ya estaba']);
  });
});
