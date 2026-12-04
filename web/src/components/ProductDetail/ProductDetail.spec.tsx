import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '@/api/products';
import { PERMISSIONS } from '@/auth/permissions';
import { saveSession } from '@/auth/session-storage';
import type { Role } from '@/auth/types';
import { AuthProvider } from '@/components/AuthProvider';
import { RequireAuth } from '@/components/RequireAuth';
import { getNotifications } from '@/notifications/notification-store';
import {
  failure,
  jsonResponse,
  mockFetch,
  mockRoutes,
  ok,
  requestsTo,
  respondWithJson,
  sentRequest,
  type FetchMock,
  type MockRoute,
} from '@/testing/mock-fetch';
import {
  makeCategories,
  makeProduct,
  makeSubcategories,
} from '@/testing/product-fixtures';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeSession } from '@/testing/session-fixtures';
import { ProductDetail } from './ProductDetail';

describe('ProductDetail', () => {
  let fetchMock: FetchMock;

  function renderDetail(id = '1', role: Role = 'admin'): void {
    saveSession(makeSession(role));
    render(
      <AuthProvider>
        <RequireAuth>
          <ProductDetail id={id} />
        </RequireAuth>
      </AuthProvider>,
    );
  }

  /** El valor que se muestra junto a una etiqueta del detalle. */
  const valueOf = (label: string): string | null =>
    screen.getByText(label, { selector: 'dt' }).nextElementSibling
      ?.textContent ?? null;

  beforeEach(() => {
    fetchMock = mockFetch();
    respondWithJson(fetchMock, 200, { status: 200, data: makeProduct() });
  });

  describe('contenido (HU-02.2)', () => {
    it('muestra toda la información del producto', async () => {
      renderDetail();

      await screen.findByText('Descripción', { selector: 'dt' });
      expect(valueOf('Descripción')).toBe(
        'Bebida Energizante Sin Azúcar 473ml Pack 6',
      );
      expect(valueOf('UPC')).toBe('795106933306');
      expect(valueOf('Categoría')).toBe('BEB');
      expect(valueOf('Subcategoría')).toBe('BEB-ENE');
      expect(valueOf('Fecha de alta')).toBe('2026-01-15T14:30:00Z');
      expect(valueOf('Agregado por')).toBe('dhernandez');
      expect(valueOf('Fecha de modificación')).toBe('2026-01-16T10:00:00Z');
      expect(valueOf('Modificado por')).toBe('kmartinez');
    });

    it('muestra exactamente esos ocho datos, en ese orden', async () => {
      renderDetail();

      await screen.findByText('UPC', { selector: 'dt' });
      expect(
        screen.getAllByRole('term').map((term) => term.textContent),
      ).toEqual([
        'Descripción',
        'UPC',
        'Categoría',
        'Subcategoría',
        'Fecha de alta',
        'Agregado por',
        'Fecha de modificación',
        'Modificado por',
      ]);
    });

    it('un UPC con ceros a la izquierda se muestra completo', async () => {
      respondWithJson(fetchMock, 200, {
        status: 200,
        data: makeProduct({ id: 3, upcCode: '000000000007' }),
      });
      renderDetail('3');

      await screen.findByText('UPC', { selector: 'dt' });
      expect(valueOf('UPC')).toBe('000000000007');
    });

    it('un producto sin descripción muestra un guion', async () => {
      respondWithJson(fetchMock, 200, {
        status: 200,
        data: makeProduct({ upcDescription: null }),
      });
      renderDetail();

      await screen.findByText('UPC', { selector: 'dt' });
      expect(valueOf('Descripción')).toBe('—');
    });

    it('permite volver al listado', async () => {
      renderDetail();

      const link = await screen.findByRole('link', {
        name: 'Volver al listado',
      });
      expect(link).toHaveAttribute('href', '/products');
    });
  });

  describe('la petición', () => {
    it('es GET /products/:id con el token en Authorization y el secreto en X-Jwt-Secret', async () => {
      const session = makeSession('admin');
      saveSession(session);
      render(
        <AuthProvider>
          <RequireAuth>
            <ProductDetail id="7" />
          </RequireAuth>
        </AuthProvider>,
      );

      await screen.findByText('UPC', { selector: 'dt' });
      const sent = sentRequest(fetchMock);
      expect(sent.method).toBe('GET');
      expect(new URL(sent.url).pathname).toBe('/products/7');
      expect(sent.headers.get('Authorization')).toBe(`Bearer ${session.token}`);
      expect(sent.headers.get('X-Jwt-Secret')).toBe('test-secret');
    });

    it('codifica el id para que un valor raro no cambie la ruta', async () => {
      renderDetail('1/delete');

      await screen.findByText('UPC', { selector: 'dt' });
      expect(new URL(sentRequest(fetchMock).url).pathname).toBe(
        '/products/1%2Fdelete',
      );
    });

    it('pide el producto una sola vez', async () => {
      renderDetail();

      await screen.findByText('UPC', { selector: 'dt' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('estados', () => {
    it('mientras carga muestra "Cargando producto…" y ningún dato', async () => {
      let release!: (response: Response) => void;
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            release = resolve;
          }),
      );
      renderDetail();

      expect(await screen.findByText('Cargando producto…')).toBeVisible();
      expect(
        screen.queryByText('UPC', { selector: 'dt' }),
      ).not.toBeInTheDocument();

      release(jsonResponse(200, { status: 200, data: makeProduct() }));
      await screen.findByText('UPC', { selector: 'dt' });
      expect(screen.queryByText('Cargando producto…')).not.toBeInTheDocument();
    });

    it('un id que no existe muestra el mensaje de la API en un toast y no el detalle (HU-02.3)', async () => {
      respondWithJson(fetchMock, 404, {
        status: 404,
        data: null,
        message: 'El producto 99 no existe',
      });
      renderDetail('99');

      expect(
        await screen.findByText('No se pudo cargar el producto'),
      ).toBeVisible();
      expect(getNotifications().map((n) => n.message)).toEqual([
        'El producto 99 no existe',
      ]);
      expect(
        screen.queryByText('UPC', { selector: 'dt' }),
      ).not.toBeInTheDocument();
    });

    it('tras un error se puede volver al listado', async () => {
      respondWithJson(fetchMock, 404, {
        status: 404,
        data: null,
        message: 'El producto 99 no existe',
      });
      renderDetail('99');

      const link = await screen.findByRole('link', {
        name: 'Volver al listado',
      });
      expect(link).toHaveAttribute('href', '/products');
    });

    it('un error inesperado lleva su detalle técnico al toast (HU-02.10)', async () => {
      respondWithJson(fetchMock, 500, {
        status: 500,
        data: null,
        message: 'fallo inesperado',
        detail: 'Error: fallo inesperado\n    at ProductsService.findOne',
      });
      renderDetail();

      await screen.findByText('No se pudo cargar el producto');
      expect(getNotifications()[0]).toMatchObject({
        message: 'fallo inesperado',
        detail: 'Error: fallo inesperado\n    at ProductsService.findOne',
      });
    });

    it('un fallo de red se avisa en un toast', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
      renderDetail();

      await screen.findByText('No se pudo cargar el producto');
      expect(getNotifications().map((n) => n.message)).toEqual([
        'No se pudo conectar con el servidor',
      ]);
    });
  });

  describe('editar en una modal', () => {
    let current: Product;

    function renderWithRoutes(role: Role = 'admin'): void {
      current = makeProduct();
      const subcategories = makeSubcategories();
      fetchMock = mockRoutes([
        { method: 'GET', pathname: '/products/1', respond: () => ok(current) },
        { method: 'GET', pathname: '/products', respond: () => ok([current]) },
        {
          method: 'GET',
          pathname: '/categories',
          respond: () => ok(makeCategories()),
        },
        ...Object.keys(subcategories).map((code): MockRoute => ({
          method: 'GET',
          pathname: `/categories/${code}/subcategories`,
          respond: () => ok(subcategories[code]),
        })),
        {
          method: 'PUT',
          pathname: '/products/1',
          respond: (request) => {
            current = { id: 1, ...(request.body as Omit<Product, 'id'>) };
            return ok(current);
          },
        },
      ]);
      saveSession(makeSession(role, 'admin@prueba.local'));
      render(
        <AuthProvider>
          <RequireAuth>
            <ProductDetail id="1" />
          </RequireAuth>
        </AuthProvider>,
      );
    }

    it('el admin ve el botón "Editar"', async () => {
      renderWithRoutes('admin');

      expect(
        await screen.findByRole('button', { name: 'Editar' }),
      ).toBeVisible();
    });

    it('el manager no lo tiene: no existe en la página (HU-04.3b)', async () => {
      renderWithRoutes('manager');

      await screen.findByText('UPC', { selector: 'dt' });
      expect(
        screen.queryByRole('button', { name: 'Editar' }),
      ).not.toBeInTheDocument();
    });

    it('abre la modal con los datos del producto', async () => {
      renderWithRoutes();

      await userEvent
        .setup()
        .click(await screen.findByRole('button', { name: 'Editar' }));

      expect(
        await screen.findByRole('dialog', { name: 'Editar producto' }),
      ).toBeVisible();
      expect(screen.getByLabelText('UPC')).toHaveValue('795106933306');
    });

    it('al guardar, cierra la modal, avisa y el detalle muestra el cambio sin recargar la página', async () => {
      renderWithRoutes();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('button', { name: 'Editar' }));
      await screen.findByRole('option', { name: 'BEB-ENE' });
      await user.clear(screen.getByLabelText('Descripción'));
      await user.type(
        screen.getByLabelText('Descripción'),
        'Descripción editada',
      );

      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      await waitFor(() =>
        expect(valueOf('Descripción')).toBe('Descripción editada'),
      );
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getNotifications().map((n) => n.message)).toEqual([
        'Producto actualizado',
      ]);
      expect(requestsTo(fetchMock, 'GET', '/products/1')).toHaveLength(2);
    });

    it('"Cancelar" cierra la modal y deja el detalle como estaba', async () => {
      renderWithRoutes();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('button', { name: 'Editar' }));
      await screen.findByRole('dialog');

      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      expect(requestsTo(fetchMock, 'PUT', '/products/1')).toHaveLength(0);
      expect(requestsTo(fetchMock, 'GET', '/products/1')).toHaveLength(1);
    });
  });

  describe('eliminar con confirmación (HU-02.8)', () => {
    let deleted: boolean;

    function renderWithDelete(
      role: Role = 'admin',
      onDelete?: () => Response,
    ): void {
      deleted = false;
      fetchMock = mockRoutes([
        {
          method: 'GET',
          pathname: '/products/1',
          respond: () => ok(makeProduct()),
        },
        {
          method: 'GET',
          pathname: '/products/1/delete',
          respond: () => {
            if (onDelete) {
              return onDelete();
            }
            deleted = true;
            return ok(null);
          },
        },
      ]);
      saveSession(makeSession(role, 'admin@prueba.local'));
      render(
        <AuthProvider>
          <RequireAuth>
            <ProductDetail id="1" />
          </RequireAuth>
        </AuthProvider>,
      );
    }

    it('el admin ve el botón "Eliminar"', async () => {
      renderWithDelete('admin');

      expect(
        await screen.findByRole('button', { name: 'Eliminar' }),
      ).toBeVisible();
    });

    it('el manager no lo tiene: no existe en la página (HU-04.3b)', async () => {
      renderWithDelete('manager');

      await screen.findByText('UPC', { selector: 'dt' });
      expect(
        screen.queryByRole('button', { name: 'Eliminar' }),
      ).not.toBeInTheDocument();
    });

    it('abre la confirmación con el UPC del producto', async () => {
      renderWithDelete();

      await userEvent
        .setup()
        .click(await screen.findByRole('button', { name: 'Eliminar' }));

      expect(
        await screen.findByText(
          '¿Eliminar el producto 795106933306? Esta acción no se puede deshacer.',
        ),
      ).toBeVisible();
    });

    it('"Cancelar" cierra la confirmación sin eliminar y deja el detalle como estaba', async () => {
      renderWithDelete();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('button', { name: 'Eliminar' }));
      await screen.findByRole('dialog', { name: 'Eliminar producto' });

      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      expect(deleted).toBe(false);
      expect(valueOf('UPC')).toBe('795106933306');
      expect(routerMock.replace).not.toHaveBeenCalled();
    });

    it('al confirmar: elimina, avisa con un toast y vuelve al listado, porque el producto ya no existe', async () => {
      renderWithDelete();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('button', { name: 'Eliminar' }));
      await screen.findByRole('dialog', { name: 'Eliminar producto' });

      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Eliminar',
        }),
      );

      await waitFor(() =>
        expect(routerMock.replace).toHaveBeenCalledWith('/products'),
      );
      expect(deleted).toBe(true);
      expect(getNotifications().map((n) => n.message)).toEqual([
        'Producto eliminado',
      ]);
      expect(routerMock.replace).toHaveBeenCalledTimes(1);
    });

    it('si el borrado falla, se queda en el detalle con la confirmación abierta', async () => {
      renderWithDelete('admin', () => failure(500, 'fallo inesperado'));
      const user = userEvent.setup();
      await user.click(await screen.findByRole('button', { name: 'Eliminar' }));
      await screen.findByRole('dialog', { name: 'Eliminar producto' });

      await user.click(
        within(screen.getByRole('dialog')).getByRole('button', {
          name: 'Eliminar',
        }),
      );

      await waitFor(() =>
        expect(getNotifications().map((n) => n.message)).toEqual([
          'fallo inesperado',
        ]),
      );
      expect(routerMock.replace).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeVisible();
    });
  });

  describe.each([...PERMISSIONS.keys()])(
    'matriz de permisos con el rol %s (T2.6, HU-04.3b)',
    (role) => {
      it.each([
        { action: 'edit' as const, name: 'Editar' },
        { action: 'delete' as const, name: 'Eliminar' },
      ])(
        'el botón "$name" existe solo si el rol puede $action',
        async ({ action, name }) => {
          fetchMock = mockRoutes([
            {
              method: 'GET',
              pathname: '/products/1',
              respond: () => ok(makeProduct()),
            },
          ]);
          saveSession(makeSession(role, 'admin@prueba.local'));
          render(
            <AuthProvider>
              <RequireAuth>
                <ProductDetail id="1" />
              </RequireAuth>
            </AuthProvider>,
          );
          await screen.findByText('UPC', { selector: 'dt' });

          const found = screen.queryAllByRole('button', { name });
          if (PERMISSIONS.get(role)?.has(action)) {
            expect(found).toHaveLength(1);
          } else {
            expect(found).toHaveLength(0);
          }
        },
      );
    },
  );

  describe('rol manager (HU-04.2)', () => {
    it('ve toda la información, sin botones de editar ni de eliminar (HU-04.3b)', async () => {
      renderDetail('1', 'manager');

      await screen.findByText('UPC', { selector: 'dt' });
      expect(valueOf('Descripción')).toBe(
        'Bebida Energizante Sin Azúcar 473ml Pack 6',
      );
      expect(
        screen.queryByRole('button', { name: /Editar|Eliminar/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: /Editar|Eliminar/ }),
      ).not.toBeInTheDocument();
    });
  });
});
