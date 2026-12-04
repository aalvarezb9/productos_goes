import { act, render, screen } from '@testing-library/react';
import { track } from '@/api/request-tracker';
import { GlobalSpinner } from './GlobalSpinner';

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('GlobalSpinner', () => {
  it('no está en la página cuando no hay peticiones', () => {
    render(<GlobalSpinner />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('aparece de inmediato cuando empieza una petición', () => {
    render(<GlobalSpinner />);
    const request = deferred();

    act(() => {
      void track(() => request.promise);
    });

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('desaparece cuando la petición termina', async () => {
    render(<GlobalSpinner />);
    const request = deferred();
    let tracked!: Promise<void>;
    act(() => {
      tracked = track(() => request.promise);
    });

    await act(async () => {
      request.resolve();
      await tracked;
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('desaparece también cuando la petición falla', async () => {
    render(<GlobalSpinner />);
    let tracked!: Promise<void>;
    act(() => {
      tracked = track(() => Promise.reject(new Error('500')));
    });

    await act(async () => {
      await tracked.catch(() => undefined);
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('sigue visible mientras quede una petición en curso', async () => {
    render(<GlobalSpinner />);
    const first = deferred();
    const second = deferred();
    let trackedFirst!: Promise<void>;
    let trackedSecond!: Promise<void>;
    act(() => {
      trackedFirst = track(() => first.promise);
      trackedSecond = track(() => second.promise);
    });

    await act(async () => {
      first.resolve();
      await trackedFirst;
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    await act(async () => {
      second.resolve();
      await trackedSecond;
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  describe('accesibilidad', () => {
    it('anuncia "Cargando…" a los lectores de pantalla', () => {
      render(<GlobalSpinner />);
      act(() => {
        void track(() => deferred().promise);
      });

      expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
      expect(screen.getByText('Cargando…')).toHaveClass('visually-hidden');
    });

    it('es un indicador único, aunque haya varias peticiones', () => {
      render(<GlobalSpinner />);
      act(() => {
        void track(() => deferred().promise);
        void track(() => deferred().promise);
        void track(() => deferred().promise);
      });

      expect(screen.getAllByRole('status')).toHaveLength(1);
    });
  });

  describe('bloqueo de la interfaz', () => {
    it('cubre toda la pantalla para que no se pueda pulsar nada debajo', () => {
      const { container } = render(<GlobalSpinner />);
      act(() => {
        void track(() => deferred().promise);
      });

      const overlay = container.firstElementChild;
      expect(overlay).toHaveClass(
        'position-fixed',
        'top-0',
        'start-0',
        'w-100',
        'h-100',
      );
    });

    it('queda por encima de los modales pero por debajo de los toasts, para poder cerrarlos', () => {
      const { container } = render(<GlobalSpinner />);
      act(() => {
        void track(() => deferred().promise);
      });

      const zIndex = Number(
        (container.firstElementChild as HTMLElement).style.zIndex,
      );
      expect(zIndex).toBeGreaterThan(1055); // modal de Bootstrap
      expect(zIndex).toBeLessThan(1090); // toast de Bootstrap
    });
  });
});
