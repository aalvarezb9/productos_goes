import { render, screen } from '@testing-library/react';
import { saveSession } from '@/auth/session-storage';
import type { Role } from '@/auth/types';
import { AuthProvider } from '@/components/AuthProvider';
import { mockFetch, respondWithJson } from '@/testing/mock-fetch';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeProducts } from '@/testing/product-fixtures';
import { makeSession } from '@/testing/session-fixtures';
import ProductsPage from './page';

function renderPage(role?: Role): ReturnType<typeof mockFetch> {
  const fetchMock = mockFetch();
  respondWithJson(fetchMock, 200, { status: 200, data: makeProducts() });
  if (role) {
    saveSession(makeSession(role));
  }
  render(
    <AuthProvider>
      <ProductsPage />
    </AuthProvider>,
  );
  return fetchMock;
}

describe('ProductsPage (/products)', () => {
  it.each(['admin', 'manager'] as const)(
    'con sesión de %s muestra la barra, el título y la tabla con los productos',
    async (role) => {
      renderPage(role);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Productos' })).toBeVisible();
      expect(await screen.findByRole('table')).toBeVisible();
      expect(screen.getByText('Leche Entera 1L')).toBeVisible();
      expect(routerMock.replace).not.toHaveBeenCalled();
    },
  );

  it('sin sesión lleva al login y ni siquiera pide los productos', () => {
    const fetchMock = renderPage();

    expect(routerMock.replace).toHaveBeenCalledWith('/login');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
