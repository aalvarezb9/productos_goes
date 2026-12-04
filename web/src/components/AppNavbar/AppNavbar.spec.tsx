import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '@/components/AuthProvider';
import { SESSION_STORAGE_KEY, saveSession } from '@/auth/session-storage';
import type { Role } from '@/auth/types';
import { getNotifications } from '@/notifications/notification-store';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeSession } from '@/testing/session-fixtures';
import { AppNavbar } from './AppNavbar';

function renderNavbar(role?: Role): void {
  if (role) {
    saveSession(makeSession(role, `${role}@prueba.local`));
  }
  render(
    <AuthProvider>
      <AppNavbar />
    </AuthProvider>,
  );
}

describe('AppNavbar', () => {
  it('muestra el nombre de la aplicación', () => {
    renderNavbar('admin');

    expect(screen.getByText('Catálogo de Productos UPC')).toBeInTheDocument();
  });

  it.each(['admin', 'manager'] as const)(
    'muestra el usuario con su rol (%s)',
    (role) => {
      renderNavbar(role);

      expect(
        screen.getByText(`${role}@prueba.local (${role})`),
      ).toBeInTheDocument();
    },
  );

  it('es una barra de navegación con el botón "Cerrar sesión"', () => {
    renderNavbar('admin');

    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Cerrar sesión' }),
    ).toBeInTheDocument();
  });

  describe('cerrar sesión (HU-03.6)', () => {
    beforeEach(async () => {
      renderNavbar('admin');
      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    });

    it('descarta el token de localStorage', () => {
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it('muestra el toast "Sesión cerrada"', () => {
      expect(getNotifications().map((n) => n.message)).toEqual([
        'Sesión cerrada',
      ]);
    });

    it('vuelve a /login una sola vez', () => {
      expect(routerMock.replace).toHaveBeenCalledTimes(1);
      expect(routerMock.replace).toHaveBeenCalledWith('/login');
    });

    it('la barra desaparece porque ya no hay sesión', () => {
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    });
  });

  it('sin sesión no se muestra nada', () => {
    renderNavbar();

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
