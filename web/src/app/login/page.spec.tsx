import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '@/components/AuthProvider';
import { saveSession } from '@/auth/session-storage';
import { mockFetch, respondWithJson } from '@/testing/mock-fetch';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeJwt, makeSession } from '@/testing/session-fixtures';
import LoginPage from './page';

function renderPage(): void {
  render(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>,
  );
}

describe('LoginPage (/login)', () => {
  it('sin sesión muestra el formulario con su título', () => {
    renderPage();

    expect(
      screen.getByRole('heading', { name: 'Catálogo de Productos UPC' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Usuario')).toBeInTheDocument();
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it('con sesión guardada lleva al listado sin mostrar el formulario (HU-03.10)', () => {
    saveSession(makeSession('admin'));

    renderPage();

    expect(routerMock.replace).toHaveBeenCalledWith('/products');
    expect(screen.queryByLabelText('Usuario')).not.toBeInTheDocument();
  });

  it('al iniciar sesión con éxito entra al listado, una sola vez (HU-03.4a)', async () => {
    const fetchMock = mockFetch();
    respondWithJson(fetchMock, 200, {
      accessToken: makeJwt({ sub: 1, role: 'manager' }),
    });
    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Usuario'), 'manager@prueba.local');
    await user.type(screen.getByLabelText('Contraseña'), 'Manager123!');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() =>
      expect(routerMock.replace).toHaveBeenCalledWith('/products'),
    );
    expect(routerMock.replace).toHaveBeenCalledTimes(1);
  });

  it('con credenciales inválidas no entra al listado', async () => {
    const fetchMock = mockFetch();
    respondWithJson(fetchMock, 401, {
      status: 401,
      data: null,
      message: 'Contraseña incorrecta',
    });
    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Usuario'), 'admin@prueba.local');
    await user.type(screen.getByLabelText('Contraseña'), 'mala');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByLabelText('Contraseña')).toHaveValue('mala'),
    );
    expect(routerMock.replace).not.toHaveBeenCalled();
  });
});
