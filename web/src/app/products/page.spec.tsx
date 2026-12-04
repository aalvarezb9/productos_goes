import { render, screen } from '@testing-library/react';
import { AuthProvider } from '@/components/AuthProvider';
import { saveSession } from '@/auth/session-storage';
import type { Role } from '@/auth/types';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeSession } from '@/testing/session-fixtures';
import ProductsPage from './page';

function renderPage(role?: Role): void {
  if (role) {
    saveSession(makeSession(role));
  }
  render(
    <AuthProvider>
      <ProductsPage />
    </AuthProvider>,
  );
}

describe('ProductsPage (/products)', () => {
  it.each(['admin', 'manager'] as const)(
    'con sesión de %s muestra la barra superior y el título',
    (role) => {
      renderPage(role);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'Productos' }),
      ).toBeInTheDocument();
      expect(routerMock.replace).not.toHaveBeenCalled();
    },
  );

  it('sin sesión lleva al login y no muestra nada del catálogo', () => {
    renderPage();

    expect(routerMock.replace).toHaveBeenCalledWith('/login');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Productos' }),
    ).not.toBeInTheDocument();
  });
});
