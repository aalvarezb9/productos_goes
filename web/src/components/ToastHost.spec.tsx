import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { getNotifications, notify } from '@/notifications/notification-store';
import { ToastHost } from './ToastHost';

describe('ToastHost', () => {
  it('no muestra nada cuando no hay notificaciones', () => {
    render(<ToastHost />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('muestra una confirmación en cuanto llega', () => {
    render(<ToastHost />);

    act(() => {
      notify.success('Producto creado');
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Producto creado');
  });

  describe('tipos', () => {
    it('un error se muestra como toast danger', () => {
      render(<ToastHost />);

      act(() => {
        notify.error('Contraseña incorrecta');
      });

      expect(screen.getByRole('alert')).toHaveClass('bg-danger');
    });

    it('una confirmación se muestra como toast success', () => {
      render(<ToastHost />);

      act(() => {
        notify.success('Sesión iniciada');
      });

      expect(screen.getByRole('alert')).toHaveClass('bg-success');
    });

    it('un aviso informativo se muestra como toast info', () => {
      render(<ToastHost />);

      act(() => {
        notify.info('Sin cambios');
      });

      expect(screen.getByRole('alert')).toHaveClass('bg-info');
    });
  });

  describe('accesibilidad', () => {
    it('los errores se anuncian de forma asertiva', () => {
      render(<ToastHost />);

      act(() => {
        notify.error('No se pudo conectar con el servidor');
      });

      expect(screen.getByRole('alert')).toHaveAttribute(
        'aria-live',
        'assertive',
      );
    });

    it('el resto se anuncia de forma cortés', () => {
      render(<ToastHost />);

      act(() => {
        notify.success('Producto creado');
        notify.info('Sin cambios');
      });

      const alerts = screen.getAllByRole('alert');
      expect(alerts).toHaveLength(2);
      alerts.forEach((alert) =>
        expect(alert).toHaveAttribute('aria-live', 'polite'),
      );
    });

    it('el botón de cerrar tiene nombre accesible en español', () => {
      render(<ToastHost />);

      act(() => {
        notify.success('Producto creado');
      });

      expect(screen.getByRole('button', { name: 'Cerrar' })).toBeVisible();
    });
  });

  describe('detalle técnico', () => {
    it('un error con detalle ofrece el desplegable "Ver detalle técnico"', () => {
      render(<ToastHost />);

      act(() => {
        notify.error('Error interno', 'QueryFailedError: relation missing');
      });

      const alert = screen.getByRole('alert');
      expect(
        within(alert).getByText('Ver detalle técnico'),
      ).toBeInTheDocument();
      expect(
        within(alert).getByText('QueryFailedError: relation missing'),
      ).toBeInTheDocument();
    });

    it('el detalle empieza plegado para no tapar el mensaje', () => {
      render(<ToastHost />);
      act(() => {
        notify.error('Error interno', 'QueryFailedError: relation missing');
      });

      const details = screen
        .getByText('Ver detalle técnico')
        .closest('details') as HTMLDetailsElement;

      expect(details.open).toBe(false);
    });

    it('un error sin detalle no muestra el desplegable', () => {
      render(<ToastHost />);

      act(() => {
        notify.error('El producto 9 no existe');
      });

      expect(screen.queryByText('Ver detalle técnico')).not.toBeInTheDocument();
    });

    it('una confirmación nunca muestra el desplegable', () => {
      render(<ToastHost />);

      act(() => {
        notify.success('Producto creado');
      });

      expect(screen.queryByText('Ver detalle técnico')).not.toBeInTheDocument();
    });
  });

  describe('cierre', () => {
    it('el botón cierra solo ese toast', () => {
      render(<ToastHost />);
      act(() => {
        notify.success('uno');
        notify.success('dos');
      });
      const first = screen.getAllByRole('alert')[0];

      fireEvent.click(within(first).getByRole('button', { name: 'Cerrar' }));

      const left = screen.getAllByRole('alert');
      expect(left).toHaveLength(1);
      expect(left[0]).toHaveTextContent('dos');
    });

    it('se cierra solo a los 4 segundos', () => {
      jest.useFakeTimers();
      try {
        render(<ToastHost />);
        act(() => {
          notify.error('Contraseña incorrecta');
        });

        act(() => {
          jest.advanceTimersByTime(3999);
        });
        expect(screen.getByRole('alert')).toBeInTheDocument();

        act(() => {
          jest.advanceTimersByTime(1);
        });
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('límites', () => {
    it('muestra como máximo 4 a la vez', () => {
      render(<ToastHost />);

      act(() => {
        ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis'].forEach((message) =>
          notify.info(message),
        );
      });

      const alerts = screen.getAllByRole('alert');
      expect(alerts).toHaveLength(4);
      expect(screen.queryByText('uno')).not.toBeInTheDocument();
      expect(screen.queryByText('dos')).not.toBeInTheDocument();
      expect(screen.getByText('seis')).toBeInTheDocument();
    });

    it('un mensaje idéntico a uno visible no se duplica', () => {
      render(<ToastHost />);

      act(() => {
        notify.error('No se pudo conectar con el servidor');
        notify.error('No se pudo conectar con el servidor');
      });

      expect(screen.getAllByRole('alert')).toHaveLength(1);
    });
  });

  describe('errores inesperados del navegador', () => {
    it('un error no controlado muestra "Ocurrió un error inesperado"', () => {
      render(<ToastHost />);

      act(() => {
        window.dispatchEvent(new ErrorEvent('error', { message: 'boom' }));
      });

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Ocurrió un error inesperado',
      );
      expect(screen.getByRole('alert')).toHaveClass('bg-danger');
    });

    it('una promesa rechazada sin capturar muestra el mismo aviso', () => {
      render(<ToastHost />);

      act(() => {
        window.dispatchEvent(new Event('unhandledrejection'));
      });

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Ocurrió un error inesperado',
      );
    });

    it('varios errores seguidos no apilan avisos idénticos', () => {
      render(<ToastHost />);

      act(() => {
        window.dispatchEvent(new ErrorEvent('error', { message: 'uno' }));
        window.dispatchEvent(new Event('unhandledrejection'));
      });

      expect(screen.getAllByRole('alert')).toHaveLength(1);
    });

    it('al desmontar deja de escuchar, para no avisar dos veces tras volver a montar', () => {
      const { unmount } = render(<ToastHost />);
      unmount();
      render(<ToastHost />);

      act(() => {
        window.dispatchEvent(new ErrorEvent('error', { message: 'boom' }));
      });

      expect(screen.getAllByRole('alert')).toHaveLength(1);
    });

    it('sin el contenedor montado no se muestra nada', () => {
      const { unmount } = render(<ToastHost />);
      unmount();

      window.dispatchEvent(new ErrorEvent('error', { message: 'boom' }));

      expect(getNotifications()).toEqual([]);
    });
  });

  describe('posición', () => {
    it('queda arriba a la derecha, por encima del spinner global', () => {
      render(<ToastHost />);
      act(() => {
        notify.success('Producto creado');
      });

      const container = screen.getByRole('alert').closest('.toast-container');
      expect(container).toHaveClass('position-fixed', 'top-0', 'end-0');
      expect(Number((container as HTMLElement).style.zIndex)).toBeGreaterThan(
        1085,
      );
    });
  });
});
