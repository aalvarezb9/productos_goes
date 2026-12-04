import { render, screen } from '@testing-library/react';
import { AuthContext, type AuthContextValue } from '@/auth/auth-context';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeSession } from '@/testing/session-fixtures';
import { RedirectIfAuthenticated } from './RedirectIfAuthenticated';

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
      <RedirectIfAuthenticated>
        <p>Formulario de login</p>
      </RedirectIfAuthenticated>
    </AuthContext.Provider>,
  );
}

describe('RedirectIfAuthenticated', () => {
  it('sin sesión muestra el contenido y no redirige', () => {
    withContext({ status: 'anonymous' });

    expect(screen.getByText('Formulario de login')).toBeInTheDocument();
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it('con sesión redirige al listado una sola vez y no muestra el contenido (HU-03.10)', () => {
    withContext({ status: 'authenticated', session: makeSession('admin') });

    expect(routerMock.replace).toHaveBeenCalledTimes(1);
    expect(routerMock.replace).toHaveBeenCalledWith('/products');
    expect(screen.queryByText('Formulario de login')).not.toBeInTheDocument();
  });

  describe('mientras se lee la sesión (HU-03.9)', () => {
    beforeEach(() => withContext({ status: 'loading' }));

    it('muestra el estado de carga y no el formulario por un instante', () => {
      expect(screen.getByRole('status')).toHaveTextContent('Cargando sesión…');
      expect(screen.queryByText('Formulario de login')).not.toBeInTheDocument();
    });

    it('no redirige todavía', () => {
      expect(routerMock.replace).not.toHaveBeenCalled();
    });
  });
});
