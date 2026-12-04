import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { saveSession } from '@/auth/session-storage';
import type { Role } from '@/auth/types';
import { AuthProvider } from '@/components/AuthProvider';
import { RequireAuth } from '@/components/RequireAuth';
import { getNotifications } from '@/notifications/notification-store';
import {
  jsonResponse,
  mockFetch,
  respondWithJson,
  sentRequest,
  type FetchMock,
} from '@/testing/mock-fetch';
import { makeProduct, makeProducts } from '@/testing/product-fixtures';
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
