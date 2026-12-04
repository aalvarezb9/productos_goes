import { render, screen } from '@testing-library/react';
import { AuthProvider } from '@/components/AuthProvider';
import { AuthContext, type AuthContextValue } from '@/auth/auth-context';
import { saveSession } from '@/auth/session-storage';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeSession } from '@/testing/session-fixtures';
import HomePage from './page';

function withContext(value: Partial<AuthContextValue>): void {
  const full: AuthContextValue = {
    status: 'anonymous',
    session: null,
    signIn: () => false,
    signOut: () => undefined,
    ...value,
  };
  render(
    <AuthContext.Provider value={full}>
      <HomePage />
    </AuthContext.Provider>,
  );
}

describe('HomePage (la raíz /)', () => {
  describe('con la sesión ya leída', () => {
    it('con sesión lleva al listado, una sola vez', () => {
      withContext({ status: 'authenticated', session: makeSession('admin') });

      expect(routerMock.replace).toHaveBeenCalledTimes(1);
      expect(routerMock.replace).toHaveBeenCalledWith('/products');
    });

    it('sin sesión lleva al login, una sola vez', () => {
      withContext({ status: 'anonymous' });

      expect(routerMock.replace).toHaveBeenCalledTimes(1);
      expect(routerMock.replace).toHaveBeenCalledWith('/login');
    });
  });

  describe('mientras se lee la sesión', () => {
    beforeEach(() => withContext({ status: 'loading' }));

    it('muestra el estado de carga', () => {
      expect(screen.getByRole('status')).toHaveTextContent('Cargando sesión…');
    });

    it('no redirige todavía: no manda al login a quien sí tiene sesión', () => {
      expect(routerMock.replace).not.toHaveBeenCalled();
    });
  });

  describe('con el proveedor real', () => {
    it('una sesión guardada lleva al listado', () => {
      saveSession(makeSession('manager'));

      render(
        <AuthProvider>
          <HomePage />
        </AuthProvider>,
      );

      expect(routerMock.replace).toHaveBeenCalledWith('/products');
      expect(routerMock.replace).not.toHaveBeenCalledWith('/login');
    });

    it('sin sesión guardada lleva al login', () => {
      render(
        <AuthProvider>
          <HomePage />
        </AuthProvider>,
      );

      expect(routerMock.replace).toHaveBeenCalledWith('/login');
      expect(routerMock.replace).not.toHaveBeenCalledWith('/products');
    });
  });

  it('ya no es una pantalla provisional: no dice "Front en construcción"', () => {
    withContext({ status: 'anonymous' });

    expect(screen.queryByText(/en construcción/i)).not.toBeInTheDocument();
  });
});
