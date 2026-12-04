import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { saveSession } from '@/auth/session-storage';
import { AuthProvider } from '@/components/AuthProvider';
import { RequireAuth } from '@/components/RequireAuth';
import { getNotifications } from '@/notifications/notification-store';
import {
  failure,
  mockRoutes,
  ok,
  requestsTo,
  type FetchMock,
  type MockRoute,
} from '@/testing/mock-fetch';
import { makeProduct } from '@/testing/product-fixtures';
import { makeSession } from '@/testing/session-fixtures';
import { DeleteProductModal } from './DeleteProductModal';

describe('DeleteProductModal', () => {
  const onClose = jest.fn();
  const onDeleted = jest.fn();
  let fetchMock: FetchMock;

  function renderModal(respond: MockRoute['respond'] = () => ok(null)): void {
    fetchMock = mockRoutes([
      { method: 'GET', pathname: '/products/1/delete', respond },
    ]);
    saveSession(makeSession('admin', 'admin@prueba.local'));
    render(
      <AuthProvider>
        <RequireAuth>
          <DeleteProductModal
            product={makeProduct()}
            onClose={onClose}
            onDeleted={onDeleted}
          />
        </RequireAuth>
      </AuthProvider>,
    );
  }

  const confirm = (): Promise<void> =>
    userEvent.setup().click(screen.getByRole('button', { name: 'Eliminar' }));
  const toastMessages = (): string[] =>
    getNotifications().map((n) => n.message);

  beforeEach(() => {
    onClose.mockClear();
    onDeleted.mockClear();
  });

  describe('contenido (HU-02.8)', () => {
    it('es un diálogo "Eliminar producto"', async () => {
      renderModal();

      expect(
        await screen.findByRole('dialog', { name: 'Eliminar producto' }),
      ).toBeVisible();
    });

    it('pide confirmación con el UPC del producto', async () => {
      renderModal();

      expect(
        await screen.findByText(
          '¿Eliminar el producto 795106933306? Esta acción no se puede deshacer.',
        ),
      ).toBeVisible();
    });

    it('ofrece "Cancelar" y "Eliminar"', async () => {
      renderModal();
      await screen.findByRole('dialog');

      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Eliminar' })).toBeVisible();
    });

    it('no envía nada hasta que se confirma', async () => {
      renderModal();
      await screen.findByRole('dialog');

      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('cerrar sin eliminar (HU-02.8b)', () => {
    it('"Cancelar" cierra sin enviar nada', async () => {
      renderModal();
      await screen.findByRole('dialog');

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('la equis tiene nombre accesible y cierra sin enviar nada', async () => {
      renderModal();
      await screen.findByRole('dialog');

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Cerrar' }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('la tecla Escape cierra sin enviar nada', async () => {
      renderModal();
      await screen.findByRole('dialog');

      await userEvent.setup().keyboard('{Escape}');

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('pulsar fuera de la ventana no cierra ni elimina', async () => {
      renderModal();
      await screen.findByRole('dialog');

      fireEvent.click(screen.getByRole('dialog'));

      expect(onClose).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('confirmar (HU-02.8c)', () => {
    it('llama a GET /products/:id/delete con el token en Authorization y sin cuerpo', async () => {
      const session = makeSession('admin', 'admin@prueba.local');
      renderModal();
      await screen.findByRole('dialog');

      await confirm();

      await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
      const [sent] = requestsTo(fetchMock, 'GET', '/products/1/delete');
      expect(sent.headers.get('Authorization')).toBe(`Bearer ${session.token}`);
      expect(sent.headers.get('X-Jwt-Secret')).toBe('test-secret');
      expect(sent.body).toBeUndefined();
    });

    it('muestra el toast "Producto eliminado" y avisa con onDeleted, sin cerrar por su cuenta', async () => {
      renderModal();
      await screen.findByRole('dialog');

      await confirm();

      await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
      expect(toastMessages()).toEqual(['Producto eliminado']);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('mientras se envía no se puede volver a confirmar', async () => {
      let release!: () => void;
      renderModal(
        () =>
          new Promise<Response>((resolve) => {
            release = () => resolve(ok(null));
          }),
      );
      await screen.findByRole('dialog');

      await confirm();
      await waitFor(() =>
        expect(requestsTo(fetchMock, 'GET', '/products/1/delete')).toHaveLength(
          1,
        ),
      );
      expect(screen.getByRole('button', { name: 'Eliminar' })).toBeDisabled();
      await confirm();

      expect(requestsTo(fetchMock, 'GET', '/products/1/delete')).toHaveLength(
        1,
      );
      release();
      await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    });
  });

  describe('cuando falla', () => {
    it('un producto que ya no existe (otro usuario lo eliminó) muestra el 404 y avisa para actualizar el listado (HU-02.8d)', async () => {
      renderModal(() => failure(404, 'El producto 1 no existe'));
      await screen.findByRole('dialog');

      await confirm();

      await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
      expect(toastMessages()).toEqual(['El producto 1 no existe']);
    });

    it('un error del servidor se muestra en un toast y la modal sigue abierta', async () => {
      renderModal(() =>
        failure(500, 'fallo inesperado', 'Error: fallo inesperado'),
      );
      await screen.findByRole('dialog');

      await confirm();

      await waitFor(() =>
        expect(toastMessages()).toEqual(['fallo inesperado']),
      );
      expect(onDeleted).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Eliminar' })).toBeEnabled();
      expect(getNotifications()[0].detail).toBe('Error: fallo inesperado');
    });

    it('un 403 (quien no es admin) se muestra en un toast y no elimina nada', async () => {
      renderModal(() => failure(403, 'Solo el rol admin puede eliminar'));
      await screen.findByRole('dialog');

      await confirm();

      await waitFor(() =>
        expect(toastMessages()).toEqual(['Solo el rol admin puede eliminar']),
      );
      expect(onDeleted).not.toHaveBeenCalled();
    });

    it('un fallo de red se muestra en un toast y se puede reintentar', async () => {
      renderModal(() => {
        throw new TypeError('Failed to fetch');
      });
      await screen.findByRole('dialog');

      await confirm();

      await waitFor(() =>
        expect(toastMessages()).toEqual([
          'No se pudo conectar con el servidor',
        ]),
      );
      expect(onDeleted).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Eliminar' })).toBeEnabled();
    });
  });
});
