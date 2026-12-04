import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '@/api/products';
import { PERMISSIONS } from '@/auth/permissions';
import { saveSession } from '@/auth/session-storage';
import type { Action, Role } from '@/auth/types';
import { AuthProvider } from '@/components/AuthProvider';
import { RequireAuth } from '@/components/RequireAuth';
import { getNotifications } from '@/notifications/notification-store';
import {
  failure,
  jsonResponse,
  mockFetch,
  mockRoutes,
  ok,
  parseRequest,
  requestsTo,
  respondWithJson,
  sentRequest,
  type FetchMock,
  type MockRoute,
} from '@/testing/mock-fetch';
import {
  makeCategories,
  makeProduct,
  makeProducts,
  makeSubcategories,
} from '@/testing/product-fixtures';
import { makeSession } from '@/testing/session-fixtures';
import { ProductsTable } from './ProductsTable';

const COLUMNS = [
  'Descripción',
  'UPC',
  'Categoría',
  'Subcategoría',
  'Fecha de alta',
  'Última modificación',
  'Acciones',
];

describe('ProductsTable', () => {
  let fetchMock: FetchMock;

  function renderTable(role: Role = 'admin'): void {
    saveSession(makeSession(role));
    render(
      <AuthProvider>
        <RequireAuth>
          <ProductsTable />
        </RequireAuth>
      </AuthProvider>,
    );
  }

  const bodyRows = (): HTMLElement[] =>
    within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row');

  beforeEach(() => {
    fetchMock = mockFetch();
    respondWithJson(fetchMock, 200, { status: 200, data: makeProducts() });
  });

  describe('listado (HU-02.1)', () => {
    it('muestra las columnas pedidas, en ese orden', async () => {
      renderTable();

      await screen.findByRole('table');
      expect(
        screen.getAllByRole('columnheader').map((header) => header.textContent),
      ).toEqual(COLUMNS);
    });

    it('muestra una fila por producto', async () => {
      renderTable();

      await screen.findByRole('table');
      expect(bodyRows()).toHaveLength(3);
    });

    it('cada fila trae descripción, UPC, categoría, subcategoría y las dos fechas tal como las devuelve la API', async () => {
      renderTable();

      await screen.findByRole('table');
      const cells = within(bodyRows()[0])
        .getAllByRole('cell')
        .map((cell) => cell.textContent);
      expect(cells.slice(0, 6)).toEqual([
        'Bebida Energizante Sin Azúcar 473ml Pack 6',
        '795106933306',
        'BEB',
        'BEB-ENE',
        '2026-01-15T14:30:00Z',
        '2026-01-16T10:00:00Z',
      ]);
    });

    it('muestra el UPC con sus ceros a la izquierda', async () => {
      renderTable();

      await screen.findByRole('table');
      expect(screen.getByText('000000000007')).toBeInTheDocument();
      expect(screen.getByText('010433218194')).toBeInTheDocument();
    });

    it('la categoría y la subcategoría se muestran como código, porque no tienen nombre', async () => {
      renderTable();

      await screen.findByRole('table');
      const second = within(bodyRows()[1]).getAllByRole('cell');
      expect(second[2]).toHaveTextContent('LAC');
      expect(second[3]).toHaveTextContent('LAC-YOG');
    });

    it('un producto sin descripción muestra un guion en lugar de una celda en blanco (HU-02.1c)', async () => {
      renderTable();

      await screen.findByRole('table');
      expect(within(bodyRows()[1]).getAllByRole('cell')[0]).toHaveTextContent(
        '—',
      );
    });

    it('la tabla tiene un nombre accesible', async () => {
      renderTable();

      expect(
        await screen.findByRole('table', { name: 'Productos del catálogo' }),
      ).toBeInTheDocument();
    });

    it('trae todos los productos que devuelve la API, sin recortar nada', async () => {
      const many = Array.from({ length: 111 }, (_, index) =>
        makeProduct({
          id: index + 1,
          upcCode: String(index + 1).padStart(12, '0'),
        }),
      );
      respondWithJson(fetchMock, 200, { status: 200, data: many });
      renderTable();

      await screen.findByRole('table');
      expect(bodyRows()).toHaveLength(111);
    });
  });

  describe('acciones por fila', () => {
    it('cada fila tiene un enlace "Ver" que lleva al detalle de su producto', async () => {
      renderTable();

      await screen.findByRole('table');
      const links = screen.getAllByRole('link', { name: /^Ver/ });
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        '/products/1',
        '/products/2',
        '/products/3',
      ]);
    });

    it('el enlace dice de qué producto es, para los lectores de pantalla', async () => {
      renderTable();

      await screen.findByRole('table');
      expect(
        screen.getByRole('link', { name: 'Ver producto 795106933306' }),
      ).toBeInTheDocument();
    });

    it('la columna "Acciones" se queda para cualquier rol, con "Ver" como única acción', async () => {
      renderTable('manager');

      await screen.findByRole('table');
      expect(
        screen.getByRole('columnheader', { name: 'Acciones' }),
      ).toBeVisible();
      expect(screen.getAllByRole('link', { name: /^Ver/ })).toHaveLength(3);
      expect(
        screen.queryByRole('button', { name: /Editar|Eliminar/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: /Editar|Eliminar/ }),
      ).not.toBeInTheDocument();
    });
  });

  describe('la petición', () => {
    it('es GET /products con el token en Authorization y el secreto en X-Jwt-Secret', async () => {
      const session = makeSession('admin');
      saveSession(session);
      render(
        <AuthProvider>
          <RequireAuth>
            <ProductsTable />
          </RequireAuth>
        </AuthProvider>,
      );

      await screen.findByRole('table');
      const sent = sentRequest(fetchMock);
      expect(sent.method).toBe('GET');
      expect(new URL(sent.url).pathname).toBe('/products');
      expect(sent.headers.get('Authorization')).toBe(`Bearer ${session.token}`);
      expect(sent.headers.get('X-Jwt-Secret')).toBe('test-secret');
    });

    it('pide el listado una sola vez', async () => {
      renderTable();

      await screen.findByRole('table');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('estados', () => {
    it('mientras carga muestra "Cargando productos…" y no la tabla (HU-02.1b)', async () => {
      let release!: (response: Response) => void;
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            release = resolve;
          }),
      );
      renderTable();

      expect(await screen.findByText('Cargando productos…')).toBeVisible();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();

      release(jsonResponse(200, { status: 200, data: makeProducts() }));
      await screen.findByRole('table');
      expect(screen.queryByText('Cargando productos…')).not.toBeInTheDocument();
    });

    it('sin productos muestra que el catálogo está vacío, en lugar de una tabla vacía', async () => {
      respondWithJson(fetchMock, 200, { status: 200, data: [] });
      renderTable();

      expect(await screen.findByText('El catálogo está vacío')).toBeVisible();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('un error de la API se avisa en un toast y la pantalla lo explica, sin tabla', async () => {
      respondWithJson(fetchMock, 500, {
        status: 500,
        data: null,
        message: 'fallo inesperado',
        detail: 'Error: fallo inesperado',
      });
      renderTable();

      expect(
        await screen.findByText('No se pudieron cargar los productos'),
      ).toBeVisible();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(getNotifications()).toEqual([
        expect.objectContaining({
          kind: 'error',
          message: 'fallo inesperado',
          detail: 'Error: fallo inesperado',
        }),
      ]);
    });

    it('un fallo de red también se avisa en un toast y se explica en pantalla', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
      renderTable();

      expect(
        await screen.findByText('No se pudieron cargar los productos'),
      ).toBeVisible();
      expect(getNotifications().map((n) => n.message)).toEqual([
        'No se pudo conectar con el servidor',
      ]);
    });

    it('"Reintentar" vuelve a pedir el listado y, si responde, muestra la tabla', async () => {
      respondWithJson(fetchMock, 500, {
        status: 500,
        data: null,
        message: 'x',
      });
      renderTable();
      await screen.findByText('No se pudieron cargar los productos');

      respondWithJson(fetchMock, 200, { status: 200, data: makeProducts() });
      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Reintentar' }));

      await screen.findByRole('table');
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(
        screen.queryByText('No se pudieron cargar los productos'),
      ).not.toBeInTheDocument();
    });

    it('no muestra "Reintentar" cuando todo va bien', async () => {
      renderTable();

      await screen.findByRole('table');
      expect(
        screen.queryByRole('button', { name: 'Reintentar' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('crear y editar en una modal (HU-02.3, HU-02.4, HU-04.3)', () => {
    let products: Product[];

    function renderWithRoutes(role: Role = 'admin', initial?: Product[]): void {
      products = initial ?? makeProducts();
      const subcategories = makeSubcategories();
      fetchMock = mockRoutes([
        { method: 'GET', pathname: '/products', respond: () => ok(products) },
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
          method: 'POST',
          pathname: '/products',
          respond: (request) => {
            const created: Product = {
              id: 200,
              ...(request.body as Omit<Product, 'id'>),
            };
            products = [...products, created];
            return jsonResponse(201, { status: 201, data: created });
          },
        },
        {
          method: 'PUT',
          pathname: '/products/1',
          respond: (request) => {
            const updated: Product = {
              id: 1,
              ...(request.body as Omit<Product, 'id'>),
            };
            products = products.map((p) => (p.id === 1 ? updated : p));
            return ok(updated);
          },
        },
      ]);
      saveSession(makeSession(role, 'admin@prueba.local'));
      render(
        <AuthProvider>
          <RequireAuth>
            <ProductsTable />
          </RequireAuth>
        </AuthProvider>,
      );
    }

    it('el admin ve "Nuevo producto" y un "Editar" por cada fila', async () => {
      renderWithRoutes('admin');

      await screen.findByRole('table');
      expect(
        screen.getByRole('button', { name: 'Nuevo producto' }),
      ).toBeVisible();
      expect(screen.getAllByRole('button', { name: /^Editar/ })).toHaveLength(
        3,
      );
    });

    it('el manager no tiene ni "Nuevo producto" ni "Editar": no existen en la página', async () => {
      renderWithRoutes('manager');

      await screen.findByRole('table');
      expect(
        screen.queryByRole('button', { name: 'Nuevo producto' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /^Editar/ }),
      ).not.toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: /^Ver/ })).toHaveLength(3);
    });

    it('"Editar" dice de qué producto es, para los lectores de pantalla', async () => {
      renderWithRoutes();

      await screen.findByRole('table');
      expect(
        screen.getByRole('button', { name: 'Editar producto 795106933306' }),
      ).toBeVisible();
    });

    it('"Nuevo producto" abre la modal con el formulario vacío', async () => {
      renderWithRoutes();
      await screen.findByRole('table');

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Nuevo producto' }));

      expect(
        await screen.findByRole('dialog', { name: 'Nuevo producto' }),
      ).toBeVisible();
      expect(screen.getByLabelText('UPC')).toHaveValue('');
    });

    it('"Editar" abre la modal con los datos de esa fila', async () => {
      renderWithRoutes();
      await screen.findByRole('table');

      await userEvent
        .setup()
        .click(
          screen.getByRole('button', { name: 'Editar producto 010433218194' }),
        );

      expect(
        await screen.findByRole('dialog', { name: 'Editar producto' }),
      ).toBeVisible();
      expect(screen.getByLabelText('UPC')).toHaveValue('010433218194');
    });

    it('"Cancelar" cierra la modal sin enviar nada y sin recargar el listado', async () => {
      renderWithRoutes();
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Nuevo producto' }));
      await screen.findByRole('dialog');
      await waitFor(() =>
        expect(
          requestsTo(fetchMock, 'GET', '/products').length,
        ).toBeGreaterThan(1),
      );
      const listRequests = requestsTo(fetchMock, 'GET', '/products').length;

      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
      expect(requestsTo(fetchMock, 'GET', '/products')).toHaveLength(
        listRequests,
      );
    });

    it('crear: guarda, avisa con un toast, cierra la modal y el listado muestra el nuevo producto (HU-02.9c)', async () => {
      renderWithRoutes();
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Nuevo producto' }));
      await screen.findByRole('option', { name: 'BEB' });
      await user.type(screen.getByLabelText('UPC'), '123456789012');
      await user.type(
        screen.getByLabelText('Descripción'),
        'Producto recién creado',
      );
      await user.selectOptions(screen.getByLabelText('Categoría'), 'BEB');
      await screen.findByRole('option', { name: 'BEB-ENE' });
      await user.selectOptions(
        screen.getByLabelText('Subcategoría'),
        'BEB-ENE',
      );

      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      expect(await screen.findByText('Producto recién creado')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getNotifications().map((n) => n.message)).toEqual([
        'Producto creado',
      ]);
      expect(bodyRows()).toHaveLength(4);
    });

    it('editar: guarda con PUT, avisa y el listado muestra el cambio', async () => {
      renderWithRoutes();
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(
        screen.getByRole('button', { name: 'Editar producto 795106933306' }),
      );
      await screen.findByRole('option', { name: 'BEB-ENE' });
      await user.clear(screen.getByLabelText('Descripción'));
      await user.type(
        screen.getByLabelText('Descripción'),
        'Descripción editada',
      );

      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      expect(await screen.findByText('Descripción editada')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(requestsTo(fetchMock, 'PUT', '/products/1')).toHaveLength(1);
      expect(getNotifications().map((n) => n.message)).toEqual([
        'Producto actualizado',
      ]);
    });

    it('si el guardado falla, la modal sigue abierta con lo escrito', async () => {
      renderWithRoutes();
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Nuevo producto' }));
      await screen.findByRole('option', { name: 'BEB' });
      await user.type(screen.getByLabelText('UPC'), '123456789012');
      await user.selectOptions(screen.getByLabelText('Categoría'), 'BEB');
      await screen.findByRole('option', { name: 'BEB-ENE' });
      await user.selectOptions(
        screen.getByLabelText('Subcategoría'),
        'BEB-ENE',
      );
      fetchMock.mockImplementation((input, init) => {
        const sent = parseRequest(input, init);
        return Promise.resolve(
          sent.method === 'POST'
            ? failure(500, 'fallo inesperado')
            : ok(products),
        );
      });

      await user.click(screen.getByRole('button', { name: 'Guardar' }));

      await waitFor(() =>
        expect(getNotifications().map((n) => n.message)).toContain(
          'fallo inesperado',
        ),
      );
      expect(screen.getByRole('dialog')).toBeVisible();
      expect(screen.getByLabelText('UPC')).toHaveValue('123456789012');
      expect(bodyRows()).toHaveLength(3);
    });

    it('con el catálogo vacío el admin puede crear el primer producto', async () => {
      renderWithRoutes('admin', []);

      expect(await screen.findByText('El catálogo está vacío')).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Nuevo producto' }),
      ).toBeVisible();
    });

    it('si el listado falla, el admin sigue pudiendo crear', async () => {
      renderWithRoutes();
      fetchMock.mockImplementation(() =>
        Promise.resolve(failure(500, 'fallo del listado')),
      );
      cleanup();
      saveSession(makeSession('admin', 'admin@prueba.local'));
      render(
        <AuthProvider>
          <RequireAuth>
            <ProductsTable />
          </RequireAuth>
        </AuthProvider>,
      );

      expect(
        await screen.findByText('No se pudieron cargar los productos'),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Nuevo producto' }),
      ).toBeVisible();
    });
  });

  describe('eliminar con confirmación (HU-02.8)', () => {
    let products: Product[];

    function renderList(
      role: Role = 'admin',
      onDelete?: (id: number) => Response,
    ): void {
      products = makeProducts();
      fetchMock = mockRoutes([
        { method: 'GET', pathname: '/products', respond: () => ok(products) },
        ...products.map((product): MockRoute => ({
          method: 'GET',
          pathname: `/products/${product.id}/delete`,
          respond: () => {
            if (onDelete) {
              return onDelete(product.id);
            }
            products = products.filter((p) => p.id !== product.id);
            return ok(null);
          },
        })),
      ]);
      saveSession(makeSession(role, 'admin@prueba.local'));
      render(
        <AuthProvider>
          <RequireAuth>
            <ProductsTable />
          </RequireAuth>
        </AuthProvider>,
      );
    }

    it('el admin ve un "Eliminar" por cada fila, que dice de qué producto es', async () => {
      renderList('admin');

      await screen.findByRole('table');
      expect(screen.getAllByRole('button', { name: /^Eliminar/ })).toHaveLength(
        3,
      );
      expect(
        screen.getByRole('button', { name: 'Eliminar producto 795106933306' }),
      ).toBeVisible();
    });

    it('el manager no tiene "Eliminar": no existe en la página', async () => {
      renderList('manager');

      await screen.findByRole('table');
      expect(
        screen.queryByRole('button', { name: /^Eliminar/ }),
      ).not.toBeInTheDocument();
    });

    it('"Eliminar" abre la confirmación con el UPC de esa fila', async () => {
      renderList();
      await screen.findByRole('table');

      await userEvent.setup().click(
        screen.getByRole('button', {
          name: 'Eliminar producto 010433218194',
        }),
      );

      expect(
        await screen.findByText(
          '¿Eliminar el producto 010433218194? Esta acción no se puede deshacer.',
        ),
      ).toBeVisible();
    });

    it('"Cancelar" cierra la confirmación sin enviar nada y el producto sigue en el listado (HU-02.8b)', async () => {
      renderList();
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(
        screen.getByRole('button', { name: 'Eliminar producto 795106933306' }),
      );
      await screen.findByRole('dialog', { name: 'Eliminar producto' });

      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      expect(requestsTo(fetchMock, 'GET', '/products/1/delete')).toHaveLength(
        0,
      );
      expect(bodyRows()).toHaveLength(3);
    });

    it('al confirmar: elimina, avisa con un toast, cierra y el producto desaparece del listado (HU-02.8c)', async () => {
      renderList();
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(
        screen.getByRole('button', { name: 'Eliminar producto 795106933306' }),
      );
      await screen.findByRole('dialog', { name: 'Eliminar producto' });

      await user.click(screen.getByRole('button', { name: 'Eliminar' }));

      await waitFor(() => expect(bodyRows()).toHaveLength(2));
      expect(screen.queryByText('795106933306')).not.toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(getNotifications().map((n) => n.message)).toEqual([
        'Producto eliminado',
      ]);
      expect(requestsTo(fetchMock, 'GET', '/products/1/delete')).toHaveLength(
        1,
      );
    });

    it('si el producto ya no existía, muestra el 404 y el listado se actualiza (HU-02.8d)', async () => {
      renderList('admin', (id) => {
        products = products.filter((p) => p.id !== id);
        return failure(404, `El producto ${id} no existe`);
      });
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(
        screen.getByRole('button', { name: 'Eliminar producto 795106933306' }),
      );
      await screen.findByRole('dialog', { name: 'Eliminar producto' });

      await user.click(screen.getByRole('button', { name: 'Eliminar' }));

      await waitFor(() => expect(bodyRows()).toHaveLength(2));
      expect(getNotifications().map((n) => n.message)).toEqual([
        'El producto 1 no existe',
      ]);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('si el borrado falla, la confirmación sigue abierta y el listado no cambia', async () => {
      renderList('admin', () => failure(500, 'fallo inesperado'));
      await screen.findByRole('table');
      const user = userEvent.setup();
      await user.click(
        screen.getByRole('button', { name: 'Eliminar producto 795106933306' }),
      );
      await screen.findByRole('dialog', { name: 'Eliminar producto' });

      await user.click(screen.getByRole('button', { name: 'Eliminar' }));

      await waitFor(() =>
        expect(getNotifications().map((n) => n.message)).toEqual([
          'fallo inesperado',
        ]),
      );
      expect(screen.getByRole('dialog')).toBeVisible();
      expect(bodyRows()).toHaveLength(3);
    });
  });

  describe.each([...PERMISSIONS.keys()])(
    'matriz de permisos con el rol %s (T2.6, HU-04.3)',
    (role) => {
      const CONTROLS: Array<{
        action: Action;
        name: string | RegExp;
        label: string;
      }> = [
        { action: 'create', name: 'Nuevo producto', label: 'Nuevo producto' },
        { action: 'edit', name: /^Editar producto/, label: 'Editar' },
        { action: 'delete', name: /^Eliminar producto/, label: 'Eliminar' },
      ];

      it.each(CONTROLS)(
        'el botón "$label" existe solo si el rol puede $action',
        async ({ action, name }) => {
          fetchMock = mockRoutes([
            {
              method: 'GET',
              pathname: '/products',
              respond: () => ok(makeProducts()),
            },
          ]);
          saveSession(makeSession(role, 'admin@prueba.local'));
          render(
            <AuthProvider>
              <RequireAuth>
                <ProductsTable />
              </RequireAuth>
            </AuthProvider>,
          );
          await screen.findByRole('table');

          const found = screen.queryAllByRole('button', { name });
          if (PERMISSIONS.get(role)?.has(action)) {
            expect(found.length).toBeGreaterThan(0);
          } else {
            expect(found).toHaveLength(0);
          }
        },
      );

      it('"Ver" y la columna "Acciones" están siempre, para cualquier rol', async () => {
        fetchMock = mockRoutes([
          {
            method: 'GET',
            pathname: '/products',
            respond: () => ok(makeProducts()),
          },
        ]);
        saveSession(makeSession(role, 'admin@prueba.local'));
        render(
          <AuthProvider>
            <RequireAuth>
              <ProductsTable />
            </RequireAuth>
          </AuthProvider>,
        );
        await screen.findByRole('table');

        expect(screen.getAllByRole('link', { name: /^Ver/ })).toHaveLength(3);
        expect(
          screen.getByRole('columnheader', { name: 'Acciones' }),
        ).toBeVisible();
      });
    },
  );

  describe('rol manager (HU-04.1)', () => {
    it('ve el mismo listado con las mismas columnas', async () => {
      renderTable('manager');

      await screen.findByRole('table');
      expect(
        screen.getAllByRole('columnheader').map((header) => header.textContent),
      ).toEqual(COLUMNS);
      expect(bodyRows()).toHaveLength(3);
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    });
  });
});
