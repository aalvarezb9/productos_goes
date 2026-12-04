import { render, screen } from '@testing-library/react';
import { saveSession } from '@/auth/session-storage';
import type { Role } from '@/auth/types';
import { AuthProvider } from '@/components/AuthProvider';
import { mockFetch, respondWithJson, sentRequest } from '@/testing/mock-fetch';
import { paramsMock, routerMock } from '@/testing/mock-next-navigation';
import { makeProduct } from '@/testing/product-fixtures';
import { makeSession } from '@/testing/session-fixtures';
import ProductDetailPage from './page';

function renderPage(id: string, role?: Role): ReturnType<typeof mockFetch> {
  paramsMock.current = { id };
  const fetchMock = mockFetch();
  respondWithJson(fetchMock, 200, {
    status: 200,
    data: makeProduct({ id: Number(id) }),
  });
  if (role) {
    saveSession(makeSession(role));
  }
  render(
    <AuthProvider>
      <ProductDetailPage />
    </AuthProvider>,
  );
  return fetchMock;
}

describe('ProductDetailPage (/products/[id])', () => {
  it.each(['admin', 'manager'] as const)(
    'con sesión de %s muestra la barra, el título y el detalle del producto de la ruta',
    async (role) => {
      const fetchMock = renderPage('7', role);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Detalle del producto' }),
      ).toBeVisible();
      expect(await screen.findByText('UPC', { selector: 'dt' })).toBeVisible();
      expect(new URL(sentRequest(fetchMock).url).pathname).toBe('/products/7');
    },
  );

  it('sin sesión lleva al login y ni siquiera pide el producto', () => {
    const fetchMock = renderPage('7');

    expect(routerMock.replace).toHaveBeenCalledWith('/login');
    expect(
      screen.queryByText('UPC', { selector: 'dt' }),
    ).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
