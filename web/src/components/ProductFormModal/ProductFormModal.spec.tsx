import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '@/api/products';
import { saveSession } from '@/auth/session-storage';
import { AuthProvider } from '@/components/AuthProvider';
import { RequireAuth } from '@/components/RequireAuth';
import {
  jsonResponse,
  mockRoutes,
  ok,
  requestsTo,
  type FetchMock,
} from '@/testing/mock-fetch';
import {
  makeCategories,
  makeProduct,
  makeProducts,
  makeSubcategories,
} from '@/testing/product-fixtures';
import { makeSession } from '@/testing/session-fixtures';
import { ProductFormModal } from './ProductFormModal';

describe('ProductFormModal', () => {
  const onClose = jest.fn();
  const onSaved = jest.fn();
  let fetchMock: FetchMock;

  function renderModal(product?: Product): void {
    fetchMock = mockRoutes([
      {
        method: 'GET',
        pathname: '/products',
        respond: () => ok(makeProducts()),
      },
      {
        method: 'GET',
        pathname: '/categories',
        respond: () => ok(makeCategories()),
      },
      {
        method: 'GET',
        pathname: '/categories/BEB/subcategories',
        respond: () => ok(makeSubcategories().BEB),
      },
      {
        method: 'POST',
        pathname: '/products',
        respond: () => jsonResponse(201, { status: 201, data: makeProduct() }),
      },
    ]);
    saveSession(makeSession('admin', 'admin@prueba.local'));
    render(
      <AuthProvider>
        <RequireAuth>
          <ProductFormModal
            product={product}
            onClose={onClose}
            onSaved={onSaved}
          />
        </RequireAuth>
      </AuthProvider>,
    );
  }

  beforeEach(() => {
    onClose.mockClear();
    onSaved.mockClear();
  });

  describe('título', () => {
    it('al crear es un diálogo "Nuevo producto"', async () => {
      renderModal();

      expect(
        await screen.findByRole('dialog', { name: 'Nuevo producto' }),
      ).toBeVisible();
    });

    it('al editar es un diálogo "Editar producto"', async () => {
      renderModal(makeProduct());

      expect(
        await screen.findByRole('dialog', { name: 'Editar producto' }),
      ).toBeVisible();
    });
  });

  describe('contenido', () => {
    it('lleva dentro el formulario, listo para usar', async () => {
      renderModal();

      expect(await screen.findByLabelText('UPC')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Guardar' })).toBeVisible();
    });

    it('al editar, el formulario trae el producto', async () => {
      renderModal(makeProduct());

      expect(await screen.findByLabelText('UPC')).toHaveValue('795106933306');
    });
  });

  describe('cerrar sin guardar', () => {
    it('"Cancelar" cierra sin enviar nada', async () => {
      renderModal();
      await screen.findByLabelText('UPC');

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });

    it('la equis de la cabecera tiene nombre accesible y cierra', async () => {
      renderModal();
      await screen.findByLabelText('UPC');

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Cerrar' }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('la tecla Escape cierra', async () => {
      renderModal();
      await screen.findByLabelText('UPC');

      await userEvent.setup().keyboard('{Escape}');

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('pulsar fuera de la ventana no cierra: no se pierde lo escrito por un clic perdido', async () => {
      renderModal();
      await screen.findByLabelText('UPC');

      fireEvent.click(screen.getByRole('dialog'));

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('guardar', () => {
    it('al guardar con éxito avisa con onSaved, y no cierra por su cuenta', async () => {
      renderModal(makeProduct());
      await screen.findByRole('option', { name: 'BEB-ENE' });
      fetchMock.mockClear();
      fetchMock.mockImplementation(() =>
        Promise.resolve(
          jsonResponse(200, { status: 200, data: makeProduct() }),
        ),
      );

      await userEvent
        .setup()
        .click(screen.getByRole('button', { name: 'Guardar' }));

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(onClose).not.toHaveBeenCalled();
    });
  });
});
