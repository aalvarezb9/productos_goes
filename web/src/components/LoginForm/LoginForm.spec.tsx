import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '@/components/AuthProvider';
import { SESSION_STORAGE_KEY } from '@/auth/session-storage';
import { getNotifications } from '@/notifications/notification-store';
import {
  mockFetch,
  respondWithJson,
  sentRequest,
  type FetchMock,
} from '@/testing/mock-fetch';
import { makeJwt } from '@/testing/session-fixtures';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  let fetchMock: FetchMock;
  let user: ReturnType<typeof userEvent.setup>;

  const field = (label: string): HTMLElement => screen.getByLabelText(label);
  const submit = (): Promise<void> =>
    user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  const toastMessages = (): string[] =>
    getNotifications().map((n) => n.message);

  async function fill(username: string, password: string): Promise<void> {
    if (username) {
      await user.type(field('Usuario'), username);
    }
    if (password) {
      await user.type(field('Contraseña'), password);
    }
  }

  beforeEach(() => {
    user = userEvent.setup();
    fetchMock = mockFetch();
    respondWithJson(fetchMock, 200, {
      accessToken: makeJwt({ sub: 1, role: 'admin' }),
    });
    render(
      <AuthProvider>
        <LoginForm />
      </AuthProvider>,
    );
  });

  describe('contenido', () => {
    it('tiene los campos "Usuario" y "Contraseña" y el botón "Iniciar sesión"', () => {
      expect(field('Usuario')).toBeInTheDocument();
      expect(field('Contraseña')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Iniciar sesión' }),
      ).toBeInTheDocument();
    });

    it('la contraseña no se muestra mientras se escribe', () => {
      expect(field('Contraseña')).toHaveAttribute('type', 'password');
    });

    it('empieza sin errores a la vista', () => {
      expect(screen.queryByText(/es obligatori/)).not.toBeInTheDocument();
    });
  });

  describe('campos vacíos (HU-03.2b)', () => {
    it('con los dos vacíos no envía la petición y marca cada campo', async () => {
      await submit();

      expect(
        await screen.findByText('El usuario es obligatorio'),
      ).toBeVisible();
      expect(screen.getByText('La contraseña es obligatoria')).toBeVisible();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('muestra además el toast "Revisa los campos marcados" (T3.6)', async () => {
      await submit();

      await waitFor(() =>
        expect(toastMessages()).toEqual(['Revisa los campos marcados']),
      );
    });

    it('con solo el usuario vacío marca solo ese campo', async () => {
      await fill('', 'Admin123!');
      await submit();

      expect(
        await screen.findByText('El usuario es obligatorio'),
      ).toBeVisible();
      expect(
        screen.queryByText('La contraseña es obligatoria'),
      ).not.toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('con solo la contraseña vacía marca solo ese campo', async () => {
      await fill('admin@prueba.local', '');
      await submit();

      expect(
        await screen.findByText('La contraseña es obligatoria'),
      ).toBeVisible();
      expect(
        screen.queryByText('El usuario es obligatorio'),
      ).not.toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('un usuario de solo espacios cuenta como vacío', async () => {
      await fill('   ', 'Admin123!');
      await submit();

      expect(
        await screen.findByText('El usuario es obligatorio'),
      ).toBeVisible();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('el campo marcado queda identificado como inválido para los lectores de pantalla', async () => {
      await submit();

      await screen.findByText('El usuario es obligatorio');
      expect(field('Usuario')).toHaveAttribute('aria-invalid', 'true');
      expect(field('Usuario')).toHaveAccessibleDescription(
        'El usuario es obligatorio',
      );
    });

    it('la contraseña vacía también queda identificada como inválida y descrita', async () => {
      await fill('admin@prueba.local', '');
      await submit();

      await screen.findByText('La contraseña es obligatoria');
      expect(field('Contraseña')).toHaveAttribute('aria-invalid', 'true');
      expect(field('Contraseña')).toHaveAccessibleDescription(
        'La contraseña es obligatoria',
      );
      expect(field('Usuario')).not.toHaveAttribute('aria-invalid');
    });

    it('el error desaparece en cuanto se corrige el campo', async () => {
      await submit();
      await screen.findByText('El usuario es obligatorio');

      await user.type(field('Usuario'), 'a');

      await waitFor(() =>
        expect(
          screen.queryByText('El usuario es obligatorio'),
        ).not.toBeInTheDocument(),
      );
      expect(field('Usuario')).not.toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('credenciales válidas (HU-03.4a, HU-03.4d)', () => {
    it('llama a GET /auth/login con el usuario y la contraseña escritos', async () => {
      await fill('admin@prueba.local', 'Admin123!');
      await submit();

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      const sent = sentRequest(fetchMock);
      const url = new URL(sent.url);
      expect(sent.method).toBe('GET');
      expect(url.pathname).toBe('/auth/login');
      expect(url.searchParams.get('username')).toBe('admin@prueba.local');
      expect(url.searchParams.get('password')).toBe('Admin123!');
      expect(sent.headers.get('X-Jwt-Secret')).toBe('test-secret');
    });

    it('guarda la sesión con el usuario escrito y el rol que lleva el token', async () => {
      await fill('admin@prueba.local', 'Admin123!');
      await submit();

      await waitFor(() =>
        expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull(),
      );
      expect(
        JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) as string),
      ).toMatchObject({ username: 'admin@prueba.local', role: 'admin' });
    });

    it('muestra el toast "Sesión iniciada"', async () => {
      await fill('admin@prueba.local', 'Admin123!');
      await submit();

      await waitFor(() => expect(toastMessages()).toEqual(['Sesión iniciada']));
    });

    it('el usuario se envía y se guarda sin los espacios de los extremos', async () => {
      await fill('  admin@prueba.local  ', 'Admin123!');
      await submit();

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      expect(
        new URL(sentRequest(fetchMock).url).searchParams.get('username'),
      ).toBe('admin@prueba.local');
    });

    it('la contraseña se envía tal cual, con sus espacios', async () => {
      await fill('admin@prueba.local', ' con espacios ');
      await submit();

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      expect(
        new URL(sentRequest(fetchMock).url).searchParams.get('password'),
      ).toBe(' con espacios ');
    });

    it('se puede iniciar sesión pulsando Intro en el campo de la contraseña', async () => {
      await fill('admin@prueba.local', 'Admin123!');
      await user.type(field('Contraseña'), '{Enter}');

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    });
  });

  describe('credenciales inválidas (HU-03.2a)', () => {
    it.each(['Usuario no existe', 'Contraseña incorrecta'])(
      'el 401 "%s" sale en un único toast y no se inicia sesión',
      async (message) => {
        respondWithJson(fetchMock, 401, { status: 401, data: null, message });
        await fill('admin@prueba.local', 'mala');
        await submit();

        await waitFor(() => expect(toastMessages()).toEqual([message]));
        expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
      },
    );

    it('el formulario sigue ahí, con lo escrito, para poder corregirlo', async () => {
      respondWithJson(fetchMock, 401, {
        status: 401,
        data: null,
        message: 'Contraseña incorrecta',
      });
      await fill('admin@prueba.local', 'mala');
      await submit();

      await waitFor(() => expect(toastMessages()).toHaveLength(1));
      expect(field('Usuario')).toHaveValue('admin@prueba.local');
      expect(field('Contraseña')).toHaveValue('mala');
    });

    it('un fallo de red muestra "No se pudo conectar con el servidor"', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
      await fill('admin@prueba.local', 'Admin123!');
      await submit();

      await waitFor(() =>
        expect(toastMessages()).toEqual([
          'No se pudo conectar con el servidor',
        ]),
      );
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it('un token de la API sin un rol válido no inicia sesión', async () => {
      respondWithJson(fetchMock, 200, {
        accessToken: makeJwt({ sub: 1, role: 'superusuario' }),
      });
      await fill('admin@prueba.local', 'Admin123!');
      await submit();

      await waitFor(() =>
        expect(toastMessages()).toEqual(['El token recibido no es válido']),
      );
      expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    });

    it('se puede reintentar tras un error', async () => {
      respondWithJson(fetchMock, 401, {
        status: 401,
        data: null,
        message: 'Contraseña incorrecta',
      });
      await fill('admin@prueba.local', 'mala');
      await submit();
      await waitFor(() => expect(toastMessages()).toHaveLength(1));

      respondWithJson(fetchMock, 200, {
        accessToken: makeJwt({ sub: 1, role: 'manager' }),
      });
      await submit();

      await waitFor(() =>
        expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull(),
      );
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });
});
