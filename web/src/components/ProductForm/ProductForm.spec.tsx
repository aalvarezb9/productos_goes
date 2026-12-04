import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '@/api/products';
import { saveSession } from '@/auth/session-storage';
import type { Role } from '@/auth/types';
import { AuthProvider } from '@/components/AuthProvider';
import { RequireAuth } from '@/components/RequireAuth';
import { getNotifications } from '@/notifications/notification-store';
import {
  failure,
  jsonResponse,
  mockRoutes,
  ok,
  requestsTo,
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
import { ProductForm } from './ProductForm';

/** Solo se finge la fecha: los temporizadores siguen reales para que `user-event` funcione. */
const ONLY_DATE = [
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'setImmediate',
  'clearImmediate',
  'nextTick',
  'queueMicrotask',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'requestIdleCallback',
  'cancelIdleCallback',
  'performance',
  'hrtime',
] as const;

const NOW = '2026-06-15T12:00:00Z';
const USERNAME = 'admin@prueba.local';
const FORMAT_MESSAGE =
  'La fecha debe estar en formato UTC ISO 8601 (AAAA-MM-DDTHH:mm:ssZ)';

describe('ProductForm', () => {
  const onSaved = jest.fn();
  const onCancel = jest.fn();
  let fetchMock: FetchMock;
  let user: ReturnType<typeof userEvent.setup>;

  /** Las rutas del catálogo y del listado; una prueba puede añadir las suyas al principio. */
  function apiRoutes(
    extra: MockRoute[] = [],
    products: Product[] = makeProducts(),
  ): MockRoute[] {
    const subcategories = makeSubcategories();
    return [
      ...extra,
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
        respond: (request) =>
          jsonResponse(201, {
            status: 201,
            data: { id: 200, ...(request.body as object) },
          }),
      },
      {
        method: 'PUT',
        pathname: '/products/1',
        respond: (request) => ok({ id: 1, ...(request.body as object) }),
      },
    ];
  }

  function renderForm(
    options: {
      product?: Product;
      role?: Role;
      routes?: MockRoute[];
    } = {},
  ): void {
    fetchMock = mockRoutes(options.routes ?? apiRoutes());
    saveSession(makeSession(options.role ?? 'admin', USERNAME));
    render(
      <AuthProvider>
        <RequireAuth>
          <ProductForm
            product={options.product}
            onSaved={onSaved}
            onCancel={onCancel}
          />
        </RequireAuth>
      </AuthProvider>,
    );
  }

  const field = (label: string): HTMLElement => screen.getByLabelText(label);
  const value = (label: string): string =>
    (field(label) as HTMLInputElement).value;
  const save = (): Promise<void> =>
    user.click(screen.getByRole('button', { name: 'Guardar' }));
  const toastMessages = (): string[] =>
    getNotifications().map((n) => n.message);

  /** Espera a que lleguen las categorías, que es cuando el formulario está listo. */
  async function ready(): Promise<void> {
    await screen.findByRole('option', { name: 'BEB' });
  }

  async function chooseClassification(
    category = 'BEB',
    subcategory = 'BEB-ENE',
  ): Promise<void> {
    await user.selectOptions(field('Categoría'), category);
    await screen.findByRole('option', { name: subcategory });
    await user.selectOptions(field('Subcategoría'), subcategory);
  }

  async function fillValidCreate(): Promise<void> {
    await user.type(field('UPC'), '123456789012');
    await user.type(field('Descripción'), 'Producto nuevo');
    await chooseClassification();
  }

  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2026-06-15T12:00:00.123Z'),
      doNotFake: [...ONLY_DATE],
    });
    user = userEvent.setup();
    onSaved.mockClear();
    onCancel.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('contenido', () => {
    it('tiene los ocho campos y los botones "Guardar" y "Cancelar"', async () => {
      renderForm();
      await ready();

      [
        'UPC',
        'Descripción',
        'Categoría',
        'Subcategoría',
        'Fecha de alta',
        'Agregado por',
        'Fecha de modificación',
        'Modificado por',
      ].forEach((label) => expect(field(label)).toBeInTheDocument());
      expect(screen.getByRole('button', { name: 'Guardar' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeVisible();
    });

    it('"Cancelar" avisa sin enviar nada', async () => {
      renderForm();
      await ready();

      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });
  });

  describe('crear: campos de auditoría prellenados (HU-02.7b)', () => {
    beforeEach(async () => {
      renderForm();
      await ready();
    });

    it('las dos fechas traen la fecha y hora actuales en UTC ISO sin milisegundos', () => {
      expect(value('Fecha de alta')).toBe(NOW);
      expect(value('Fecha de modificación')).toBe(NOW);
    });

    it('los dos usuarios traen el de la sesión', () => {
      expect(value('Agregado por')).toBe(USERNAME);
      expect(value('Modificado por')).toBe(USERNAME);
    });

    it('el UPC, la descripción y la clasificación empiezan vacíos', () => {
      expect(value('UPC')).toBe('');
      expect(value('Descripción')).toBe('');
      expect(value('Categoría')).toBe('');
      expect(value('Subcategoría')).toBe('');
    });

    it('son editables', async () => {
      await user.clear(field('Agregado por'));
      await user.type(field('Agregado por'), 'mrivera');

      expect(value('Agregado por')).toBe('mrivera');
    });
  });

  describe('editar: campos prellenados (HU-02.7c, HU-E3.5)', () => {
    beforeEach(async () => {
      renderForm({
        product: makeProduct({
          modifiedBy: 'kmartinez',
          updatedDate: '2026-01-16T10:00:00Z',
        }),
      });
      await screen.findByRole('option', { name: 'BEB-ENE' });
    });

    it('trae los datos del producto', () => {
      expect(value('UPC')).toBe('795106933306');
      expect(value('Descripción')).toBe(
        'Bebida Energizante Sin Azúcar 473ml Pack 6',
      );
      expect(value('Fecha de alta')).toBe('2026-01-15T14:30:00Z');
      expect(value('Agregado por')).toBe('dhernandez');
    });

    it('"Fecha de modificación" y "Modificado por" se actualizan con la fecha actual y el usuario de la sesión', () => {
      expect(value('Fecha de modificación')).toBe(NOW);
      expect(value('Modificado por')).toBe(USERNAME);
    });

    it('trae la categoría y la subcategoría del producto, y la lista ya tiene las de esa categoría', () => {
      expect(value('Categoría')).toBe('BEB');
      expect(value('Subcategoría')).toBe('BEB-ENE');
      expect(
        screen
          .getAllByRole('option')
          .map((option) => option.textContent)
          .filter((text) => text?.startsWith('BEB-')),
      ).toEqual(['BEB-ENE', 'BEB-JUG']);
    });
  });

  describe('editar un producto sin descripción', () => {
    it('deja el campo vacío, no el texto "null"', async () => {
      renderForm({ product: makeProduct({ upcDescription: null }) });
      await screen.findByRole('option', { name: 'BEB-ENE' });

      expect(value('Descripción')).toBe('');
    });
  });

  describe('campos obligatorios (HU-02.4)', () => {
    it('sin UPC, categoría ni subcategoría no se envía y cada campo lo indica', async () => {
      renderForm();
      await ready();

      await save();

      expect(await screen.findByText('El UPC es obligatorio')).toBeVisible();
      expect(screen.getByText('La categoría es obligatoria')).toBeVisible();
      expect(screen.getByText('La subcategoría es obligatoria')).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });

    it('además muestra el toast "Revisa los campos marcados"', async () => {
      renderForm();
      await ready();

      await save();

      await waitFor(() =>
        expect(toastMessages()).toEqual(['Revisa los campos marcados']),
      );
    });

    it('un campo con error queda identificado como inválido y descrito', async () => {
      renderForm();
      await ready();

      await save();

      await screen.findByText('El UPC es obligatorio');
      expect(field('UPC')).toHaveAttribute('aria-invalid', 'true');
      expect(field('UPC')).toHaveAccessibleDescription('El UPC es obligatorio');
      expect(field('Categoría')).toHaveAttribute('aria-invalid', 'true');
    });

    it('el error desaparece en cuanto se corrige el campo', async () => {
      renderForm();
      await ready();
      await save();
      await screen.findByText('La categoría es obligatoria');

      await user.selectOptions(field('Categoría'), 'BEB');

      await waitFor(() =>
        expect(
          screen.queryByText('La categoría es obligatoria'),
        ).not.toBeInTheDocument(),
      );
    });

    it('"Agregado por" y "Modificado por" vacíos tampoco se aceptan', async () => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field('Agregado por'));
      await user.clear(field('Modificado por'));

      await save();

      expect(
        await screen.findByText('Agregado por es obligatorio'),
      ).toBeVisible();
      expect(screen.getByText('Modificado por es obligatorio')).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });
  });

  describe('formato del UPC (HU-02.4b)', () => {
    it.each([
      ['con menos de 12 dígitos', '12345'],
      ['con 13 dígitos', '1234567890123'],
      ['con letras', '12345678901A'],
      ['con espacios en medio', '1234 5678 9012'],
      ['con un decimal', '1234567890.2'],
    ])('un UPC %s no se envía', async (_caso, upc) => {
      renderForm();
      await ready();
      await user.type(field('UPC'), upc);
      await chooseClassification();

      await save();

      expect(
        await screen.findByText('El UPC debe tener 12 dígitos numéricos'),
      ).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });

    it('un UPC con espacios en los extremos se recorta y se acepta', async () => {
      renderForm();
      await ready();
      await user.type(field('UPC'), '  123456789012  ');
      await chooseClassification();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(
        (
          requestsTo(fetchMock, 'POST', '/products')[0].body as {
            upcCode: string;
          }
        ).upcCode,
      ).toBe('123456789012');
    });

    it('un UPC con ceros a la izquierda se envía como texto, sin perderlos', async () => {
      renderForm();
      await ready();
      await user.type(field('UPC'), '000000000099');
      await chooseClassification();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(
        (
          requestsTo(fetchMock, 'POST', '/products')[0].body as {
            upcCode: string;
          }
        ).upcCode,
      ).toBe('000000000099');
    });
  });

  describe('máximos de longitud (HU-02.4c)', () => {
    it('una descripción de más de 255 caracteres no se envía', async () => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field('Descripción'));
      await user.click(field('Descripción'));
      await user.paste('x'.repeat(256));

      await save();

      expect(
        await screen.findByText(
          'La descripción no puede pasar de 255 caracteres',
        ),
      ).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });

    it('una descripción de exactamente 255 caracteres sí se envía', async () => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field('Descripción'));
      await user.click(field('Descripción'));
      await user.paste('x'.repeat(255));

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    });

    it.each([
      ['Agregado por', 'Agregado por no puede pasar de 100 caracteres'],
      ['Modificado por', 'Modificado por no puede pasar de 100 caracteres'],
    ])('"%s" de más de 100 caracteres no se envía', async (label, message) => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field(label));
      await user.click(field(label));
      await user.paste('u'.repeat(101));

      await save();

      expect(await screen.findByText(message)).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });
  });

  describe('fechas (HU-02.7d)', () => {
    it.each([
      ['sin la zona horaria', '2026-01-15T14:30:00'],
      ['con milisegundos', '2026-01-15T14:30:00.000Z'],
      ['con el formato local', '15/01/2026 14:30'],
      ['con un mes que no existe', '2026-13-01T10:00:00Z'],
      ['con el 30 de febrero', '2026-02-30T10:00:00Z'],
      ['con una hora que no existe', '2026-01-15T25:00:00Z'],
      ['vacía', ''],
    ])('una fecha de alta %s no se envía', async (_caso, date) => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field('Fecha de alta'));
      if (date) {
        await user.type(field('Fecha de alta'), date);
      }

      await save();

      expect(await screen.findByText(FORMAT_MESSAGE)).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });

    it('la fecha de modificación se valida igual', async () => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field('Fecha de modificación'));
      await user.type(field('Fecha de modificación'), '2026-02-30T10:00:00Z');

      await save();

      expect(await screen.findByText(FORMAT_MESSAGE)).toBeVisible();
    });

    it('el 29 de febrero de un año bisiesto sí es una fecha válida', async () => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field('Fecha de alta'));
      await user.type(field('Fecha de alta'), '2028-02-29T10:00:00Z');

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    });
  });

  describe('UPC duplicado (HU-02.5)', () => {
    it('pide el listado completo una sola vez al abrir el formulario', async () => {
      renderForm();
      await ready();
      await waitFor(() =>
        expect(requestsTo(fetchMock, 'GET', '/products')).toHaveLength(1),
      );

      await user.type(field('UPC'), '123');
      await user.type(field('UPC'), '456');

      expect(requestsTo(fetchMock, 'GET', '/products')).toHaveLength(1);
    });

    it('un UPC que ya existe no se envía y se informa que ya existe', async () => {
      renderForm();
      await ready();
      await waitFor(() =>
        expect(requestsTo(fetchMock, 'GET', '/products')).toHaveLength(1),
      );
      await user.type(field('UPC'), '795106933306');
      await chooseClassification();

      await save();

      expect(
        await screen.findByText('El upcCode 795106933306 ya existe'),
      ).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });

    it('detecta también uno con ceros a la izquierda', async () => {
      renderForm();
      await ready();
      await waitFor(() =>
        expect(requestsTo(fetchMock, 'GET', '/products')).toHaveLength(1),
      );
      await user.type(field('UPC'), '000000000007');
      await chooseClassification();

      await save();

      expect(
        await screen.findByText('El upcCode 000000000007 ya existe'),
      ).toBeVisible();
    });

    it('al editar, el UPC del propio producto no cuenta como duplicado (HU-02.5b)', async () => {
      renderForm({ product: makeProduct() });
      await screen.findByRole('option', { name: 'BEB-ENE' });

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(screen.queryByText(/ya existe/)).not.toBeInTheDocument();
    });

    it('al editar, cambiar el UPC por el de otro producto sí es un duplicado', async () => {
      renderForm({ product: makeProduct() });
      await screen.findByRole('option', { name: 'BEB-ENE' });
      await waitFor(() =>
        expect(requestsTo(fetchMock, 'GET', '/products')).toHaveLength(1),
      );
      await user.clear(field('UPC'));
      await user.type(field('UPC'), '010433218194');

      await save();

      expect(
        await screen.findByText('El upcCode 010433218194 ya existe'),
      ).toBeVisible();
      expect(requestsTo(fetchMock, 'PUT', '/products/1')).toHaveLength(0);
    });

    it('si no se puede bajar el listado, el formulario sigue usable y la API decide', async () => {
      renderForm({
        routes: apiRoutes([
          {
            method: 'GET',
            pathname: '/products',
            respond: () => failure(500, 'fallo del listado'),
          },
        ]),
      });
      await ready();
      await fillValidCreate();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(toastMessages()).toContain('fallo del listado');
    });
  });

  describe('la API rechaza el UPC con un 409 (HU-02.5c)', () => {
    beforeEach(async () => {
      renderForm({
        routes: apiRoutes([
          {
            method: 'POST',
            pathname: '/products',
            respond: () => failure(409, 'El upcCode 123456789012 ya existe'),
          },
        ]),
      });
      await ready();
      await fillValidCreate();
      await save();
    });

    it('marca el campo UPC con el mensaje de la API', async () => {
      expect(
        await screen.findByText('El upcCode 123456789012 ya existe'),
      ).toBeVisible();
      expect(field('UPC')).toHaveAttribute('aria-invalid', 'true');
    });

    it('muestra también el toast con el mensaje de la API', async () => {
      await waitFor(() =>
        expect(toastMessages()).toContain('El upcCode 123456789012 ya existe'),
      );
    });

    it('se queda en el formulario con lo que el usuario escribió (HU-02.9c)', async () => {
      await screen.findByText('El upcCode 123456789012 ya existe');

      expect(onSaved).not.toHaveBeenCalled();
      expect(value('UPC')).toBe('123456789012');
      expect(value('Descripción')).toBe('Producto nuevo');
      expect(value('Categoría')).toBe('BEB');
      expect(value('Subcategoría')).toBe('BEB-ENE');
    });
  });

  describe('listas dependientes Categoría → Subcategoría (HU-E3)', () => {
    const subcategoryOptions = (): string[] =>
      Array.from((field('Subcategoría') as HTMLSelectElement).options)
        .map((option) => option.textContent ?? '')
        .filter((text) => text.startsWith('BEB-') || text.startsWith('LAC-'));

    it('la lista de categorías se carga de GET /categories, con un solo pedido (HU-E3.1)', async () => {
      renderForm();
      await ready();

      expect(
        screen
          .getAllByRole('option')
          .map((option) => option.textContent)
          .filter((text) => ['BEB', 'LAC', 'SNK'].includes(text ?? '')),
      ).toEqual(['BEB', 'LAC', 'SNK']);
      expect(requestsTo(fetchMock, 'GET', '/categories')).toHaveLength(1);
    });

    it('la subcategoría está desactivada y sin opciones hasta elegir una categoría', async () => {
      renderForm();
      await ready();

      expect(field('Subcategoría')).toBeDisabled();
      expect(subcategoryOptions()).toEqual([]);
      expect(
        requestsTo(fetchMock, 'GET', '/categories/BEB/subcategories'),
      ).toHaveLength(0);
    });

    it('al elegir una categoría se piden sus subcategorías y solo se muestran esas (HU-E3.2, HU-E3.6)', async () => {
      renderForm();
      await ready();

      await user.selectOptions(field('Categoría'), 'BEB');
      await screen.findByRole('option', { name: 'BEB-ENE' });

      expect(field('Subcategoría')).toBeEnabled();
      expect(subcategoryOptions()).toEqual(['BEB-ENE', 'BEB-JUG']);
      expect(
        requestsTo(fetchMock, 'GET', '/categories/BEB/subcategories'),
      ).toHaveLength(1);
    });

    it('al cambiar de categoría se limpia la subcategoría y se cargan las de la nueva (HU-E3.3)', async () => {
      renderForm();
      await ready();
      await chooseClassification('BEB', 'BEB-ENE');

      await user.selectOptions(field('Categoría'), 'LAC');
      await screen.findByRole('option', { name: 'LAC-LEC' });

      expect(value('Subcategoría')).toBe('');
      expect(subcategoryOptions()).toEqual(['LAC-LEC', 'LAC-YOG']);
    });

    it('la subcategoría limpiada vuelve a ser obligatoria', async () => {
      renderForm();
      await ready();
      await user.type(field('UPC'), '123456789012');
      await chooseClassification('BEB', 'BEB-ENE');
      await user.selectOptions(field('Categoría'), 'LAC');
      await screen.findByRole('option', { name: 'LAC-LEC' });

      await save();

      expect(
        await screen.findByText('La subcategoría es obligatoria'),
      ).toBeVisible();
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
    });

    it('volver a una categoría ya consultada no repite el pedido (HU-E3.4)', async () => {
      renderForm();
      await ready();

      await user.selectOptions(field('Categoría'), 'BEB');
      await screen.findByRole('option', { name: 'BEB-ENE' });
      await user.selectOptions(field('Categoría'), 'LAC');
      await screen.findByRole('option', { name: 'LAC-LEC' });
      await user.selectOptions(field('Categoría'), 'BEB');
      await screen.findByRole('option', { name: 'BEB-ENE' });

      expect(
        requestsTo(fetchMock, 'GET', '/categories/BEB/subcategories'),
      ).toHaveLength(1);
      expect(
        requestsTo(fetchMock, 'GET', '/categories/LAC/subcategories'),
      ).toHaveLength(1);
    });

    it('una categoría sin subcategorías lo indica y deja la lista vacía (HU-E3.7)', async () => {
      renderForm();
      await ready();

      await user.selectOptions(field('Categoría'), 'SNK');

      expect(
        await screen.findByText('Esta categoría no tiene subcategorías'),
      ).toBeVisible();
      expect(subcategoryOptions()).toEqual([]);
    });

    it('si fallan las categorías, sale el toast y el formulario sigue usable (HU-E3.8)', async () => {
      renderForm({
        routes: apiRoutes([
          {
            method: 'GET',
            pathname: '/categories',
            respond: () => failure(500, 'fallo de categorías'),
          },
        ]),
      });
      await waitFor(() =>
        expect(toastMessages()).toContain('fallo de categorías'),
      );

      expect(field('UPC')).toBeEnabled();
      await user.type(field('UPC'), '123456789012');
      expect(value('UPC')).toBe('123456789012');
    });

    it('si fallan las subcategorías, sale el toast y se puede elegir otra categoría', async () => {
      renderForm({
        routes: apiRoutes([
          {
            method: 'GET',
            pathname: '/categories/BEB/subcategories',
            respond: () => failure(500, 'fallo de subcategorías'),
          },
        ]),
      });
      await ready();

      await user.selectOptions(field('Categoría'), 'BEB');
      await waitFor(() =>
        expect(toastMessages()).toContain('fallo de subcategorías'),
      );
      await user.selectOptions(field('Categoría'), 'LAC');
      await screen.findByRole('option', { name: 'LAC-LEC' });

      expect(subcategoryOptions()).toEqual(['LAC-LEC', 'LAC-YOG']);
    });

    it('una respuesta tardía de la categoría anterior no pisa las subcategorías de la actual (HU-E3.9)', async () => {
      let releaseBeb!: () => void;
      renderForm({
        routes: apiRoutes([
          {
            method: 'GET',
            pathname: '/categories/BEB/subcategories',
            respond: () =>
              new Promise<Response>((resolve) => {
                releaseBeb = () => resolve(ok(makeSubcategories().BEB));
              }),
          },
        ]),
      });
      await ready();

      await user.selectOptions(field('Categoría'), 'BEB');
      await waitFor(() => expect(releaseBeb).toBeDefined());
      await user.selectOptions(field('Categoría'), 'LAC');
      await screen.findByRole('option', { name: 'LAC-LEC' });
      releaseBeb();
      await waitFor(() =>
        expect(
          requestsTo(fetchMock, 'GET', '/categories/BEB/subcategories'),
        ).toHaveLength(1),
      );

      expect(subcategoryOptions()).toEqual(['LAC-LEC', 'LAC-YOG']);
    });
  });

  describe('dos categorías pedidas casi a la vez', () => {
    it('si llega la respuesta de la primera mientras la segunda sigue en curso, la segunda no se pide dos veces', async () => {
      let releaseBeb!: () => void;
      let releaseLac!: () => void;
      renderForm({
        routes: apiRoutes([
          {
            method: 'GET',
            pathname: '/categories/BEB/subcategories',
            respond: () =>
              new Promise<Response>((resolve) => {
                releaseBeb = () => resolve(ok(makeSubcategories().BEB));
              }),
          },
          {
            method: 'GET',
            pathname: '/categories/LAC/subcategories',
            respond: () =>
              new Promise<Response>((resolve) => {
                releaseLac = () => resolve(ok(makeSubcategories().LAC));
              }),
          },
        ]),
      });
      await ready();
      await user.selectOptions(field('Categoría'), 'BEB');
      await user.selectOptions(field('Categoría'), 'LAC');
      await waitFor(() => expect(releaseBeb).toBeDefined());
      await waitFor(() => expect(releaseLac).toBeDefined());

      // La respuesta de BEB llega y se procesa del todo mientras la de LAC sigue en curso.
      await act(async () => {
        releaseBeb();
        await new Promise((resolve) => setTimeout(resolve, 50));
      });
      expect(
        requestsTo(fetchMock, 'GET', '/categories/LAC/subcategories'),
      ).toHaveLength(1);

      releaseLac();
      await screen.findByRole('option', { name: 'LAC-LEC' });

      expect(
        requestsTo(fetchMock, 'GET', '/categories/LAC/subcategories'),
      ).toHaveLength(1);
      expect(
        requestsTo(fetchMock, 'GET', '/categories/BEB/subcategories'),
      ).toHaveLength(1);
    });
  });

  describe('envío al crear (HU-02.7, HU-02.9)', () => {
    it('hace POST /products con todos los campos y el token en el cuerpo', async () => {
      const session = makeSession('admin', USERNAME);
      renderForm();
      await ready();
      await fillValidCreate();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      const [sent] = requestsTo(fetchMock, 'POST', '/products');
      expect(sent.body).toEqual({
        upcCode: '123456789012',
        upcDescription: 'Producto nuevo',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        dateAdded: NOW,
        addedBy: USERNAME,
        updatedDate: NOW,
        modifiedBy: USERNAME,
        token: session.token,
      });
      expect(sent.headers.get('X-Jwt-Secret')).toBe('test-secret');
      expect(sent.headers.has('Authorization')).toBe(false);
    });

    it('envía la categoría y la subcategoría tal como se eligieron de la lista (HU-02.9b)', async () => {
      renderForm();
      await ready();
      await user.type(field('UPC'), '123456789012');
      await chooseClassification('LAC', 'LAC-YOG');

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(requestsTo(fetchMock, 'POST', '/products')[0].body).toMatchObject({
        categoryCode: 'LAC',
        subCategoryCode: 'LAC-YOG',
      });
    });

    it('envía las fechas y los usuarios tal como el usuario los ve en pantalla', async () => {
      renderForm();
      await ready();
      await fillValidCreate();
      await user.clear(field('Fecha de alta'));
      await user.type(field('Fecha de alta'), '2025-03-01T08:15:30Z');
      await user.clear(field('Agregado por'));
      await user.type(field('Agregado por'), 'mrivera');

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(requestsTo(fetchMock, 'POST', '/products')[0].body).toMatchObject({
        dateAdded: '2025-03-01T08:15:30Z',
        addedBy: 'mrivera',
      });
    });

    it('una descripción vacía se envía como null', async () => {
      renderForm();
      await ready();
      await user.type(field('UPC'), '123456789012');
      await chooseClassification();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(requestsTo(fetchMock, 'POST', '/products')[0].body).toMatchObject({
        upcDescription: null,
      });
    });

    it('una descripción con espacios en los extremos se envía recortada', async () => {
      renderForm();
      await ready();
      await user.type(field('UPC'), '123456789012');
      await user.type(field('Descripción'), '  Leche  ');
      await chooseClassification();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(requestsTo(fetchMock, 'POST', '/products')[0].body).toMatchObject({
        upcDescription: 'Leche',
      });
    });

    it('al terminar bien muestra "Producto creado" y avisa para volver al listado (HU-02.9c)', async () => {
      renderForm();
      await ready();
      await fillValidCreate();

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(toastMessages()).toEqual(['Producto creado']);
    });

    it('mientras se envía no se puede enviar de nuevo (HU-02.9d)', async () => {
      let release!: () => void;
      renderForm({
        routes: apiRoutes([
          {
            method: 'POST',
            pathname: '/products',
            respond: () =>
              new Promise<Response>((resolve) => {
                release = () => resolve(ok({ id: 200 }));
              }),
          },
        ]),
      });
      await ready();
      await fillValidCreate();

      await save();
      await waitFor(() =>
        expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(1),
      );
      expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
      await save();

      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(1);
      release();
      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    });

    it('un error de la API deja al usuario en el formulario con lo que escribió y con el toast', async () => {
      renderForm({
        routes: apiRoutes([
          {
            method: 'POST',
            pathname: '/products',
            respond: () =>
              failure(500, 'fallo inesperado', 'Error: fallo inesperado'),
          },
        ]),
      });
      await ready();
      await fillValidCreate();

      await save();

      await waitFor(() =>
        expect(toastMessages()).toEqual(['fallo inesperado']),
      );
      expect(onSaved).not.toHaveBeenCalled();
      expect(value('UPC')).toBe('123456789012');
      expect(value('Descripción')).toBe('Producto nuevo');
      expect(getNotifications()[0].detail).toBe('Error: fallo inesperado');
    });

    it('un 400 de la API (por ejemplo, la subcategoría no es de la categoría) también se queda en el formulario', async () => {
      renderForm({
        routes: apiRoutes([
          {
            method: 'POST',
            pathname: '/products',
            respond: () =>
              failure(
                400,
                'La subcategoría BEB-ENE no pertenece a la categoría LAC',
              ),
          },
        ]),
      });
      await ready();
      await fillValidCreate();

      await save();

      await waitFor(() =>
        expect(toastMessages()).toEqual([
          'La subcategoría BEB-ENE no pertenece a la categoría LAC',
        ]),
      );
      expect(onSaved).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
    });

    it('un fallo de red deja el formulario como estaba', async () => {
      renderForm({
        routes: apiRoutes([
          {
            method: 'POST',
            pathname: '/products',
            respond: () => {
              throw new TypeError('Failed to fetch');
            },
          },
        ]),
      });
      await ready();
      await fillValidCreate();

      await save();

      await waitFor(() =>
        expect(toastMessages()).toEqual([
          'No se pudo conectar con el servidor',
        ]),
      );
      expect(onSaved).not.toHaveBeenCalled();
      expect(value('UPC')).toBe('123456789012');
    });
  });

  describe('envío al editar (HU-02.7, HU-02.9)', () => {
    beforeEach(async () => {
      renderForm({ product: makeProduct() });
      await screen.findByRole('option', { name: 'BEB-ENE' });
    });

    it('hace PUT /products/:id con todos los campos y el token en el cuerpo', async () => {
      const session = makeSession('admin', USERNAME);
      await user.clear(field('Descripción'));
      await user.type(field('Descripción'), 'Descripción nueva');

      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(requestsTo(fetchMock, 'POST', '/products')).toHaveLength(0);
      const [sent] = requestsTo(fetchMock, 'PUT', '/products/1');
      expect(sent.body).toEqual({
        upcCode: '795106933306',
        upcDescription: 'Descripción nueva',
        categoryCode: 'BEB',
        subCategoryCode: 'BEB-ENE',
        dateAdded: '2026-01-15T14:30:00Z',
        addedBy: 'dhernandez',
        updatedDate: NOW,
        modifiedBy: USERNAME,
        token: session.token,
      });
      expect(sent.headers.has('Authorization')).toBe(false);
    });

    it('al terminar bien muestra "Producto actualizado"', async () => {
      await save();

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      expect(toastMessages()).toEqual(['Producto actualizado']);
    });

    it('editar sigue exigiendo los tres campos obligatorios', async () => {
      await user.clear(field('UPC'));

      await save();

      expect(await screen.findByText('El UPC es obligatorio')).toBeVisible();
      expect(requestsTo(fetchMock, 'PUT', '/products/1')).toHaveLength(0);
    });
  });
});
