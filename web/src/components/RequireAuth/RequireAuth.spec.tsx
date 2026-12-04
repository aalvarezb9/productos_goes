import { render, screen } from '@testing-library/react';
import { AuthProvider } from '@/components/AuthProvider';
import { AuthContext, type AuthContextValue } from '@/auth/auth-context';
import { saveSession } from '@/auth/session-storage';
import type { Action } from '@/auth/types';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeSession } from '@/testing/session-fixtures';
import { RequireAuth } from './RequireAuth';

function withContext(value: Partial<AuthContextValue>, action?: Action): void {
  const full: AuthContextValue = {
    status: 'anonymous',
    session: null,
    signIn: () => false,
    signOut: () => undefined,
    ...value,
  };
  render(
    <AuthContext.Provider value={full}>
      <RequireAuth action={action}>
        <p>Contenido protegido</p>
      </RequireAuth>
    </AuthContext.Provider>,
  );
}

describe('RequireAuth', () => {
  describe('mientras se lee la sesión (HU-03.9)', () => {
    beforeEach(() => withContext({ status: 'loading' }));

    it('muestra un estado de carga accesible', () => {
      expect(screen.getByRole('status')).toHaveTextContent('Cargando sesión…');
    });

    it('ni muestra el contenido ni redirige: no manda al login por un instante', () => {
      expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument();
      expect(routerMock.replace).not.toHaveBeenCalled();
    });
  });

  describe('sin sesión', () => {
    it('redirige a /login una sola vez y no muestra el contenido (T2.4)', () => {
      withContext({ status: 'anonymous' });

      expect(routerMock.replace).toHaveBeenCalledTimes(1);
      expect(routerMock.replace).toHaveBeenCalledWith('/login');
      expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument();
    });

    it('redirige a /login aunque se exija una acción', () => {
      withContext({ status: 'anonymous' }, 'create');

      expect(routerMock.replace).toHaveBeenCalledWith('/login');
    });
  });

  describe('con sesión', () => {
    it('sin acción requerida muestra el contenido a cualquier rol', () => {
      withContext({ status: 'authenticated', session: makeSession('manager') });

      expect(screen.getByText('Contenido protegido')).toBeInTheDocument();
      expect(routerMock.replace).not.toHaveBeenCalled();
    });

    it.each<[Action]>([['view'], ['create'], ['edit'], ['delete']])(
      'el admin entra con la acción %s',
      (action) => {
        withContext(
          { status: 'authenticated', session: makeSession('admin') },
          action,
        );

        expect(screen.getByText('Contenido protegido')).toBeInTheDocument();
        expect(routerMock.replace).not.toHaveBeenCalled();
      },
    );

    it('el manager entra a lo que solo requiere ver', () => {
      withContext(
        { status: 'authenticated', session: makeSession('manager') },
        'view',
      );

      expect(screen.getByText('Contenido protegido')).toBeInTheDocument();
    });

    it.each<[Action]>([['create'], ['edit'], ['delete']])(
      'el manager que pide %s va al listado sin ver el contenido (T2.3)',
      (action) => {
        withContext(
          { status: 'authenticated', session: makeSession('manager') },
          action,
        );

        expect(routerMock.replace).toHaveBeenCalledTimes(1);
        expect(routerMock.replace).toHaveBeenCalledWith('/products');
        expect(
          screen.queryByText('Contenido protegido'),
        ).not.toBeInTheDocument();
      },
    );
  });

  describe('con el proveedor real', () => {
    function renderReal(action?: Action): void {
      render(
        <AuthProvider>
          <RequireAuth action={action}>
            <p>Contenido protegido</p>
          </RequireAuth>
        </AuthProvider>,
      );
    }

    it('con sesión guardada muestra el contenido sin pasar por el login', () => {
      saveSession(makeSession('admin'));

      renderReal('create');

      expect(screen.getByText('Contenido protegido')).toBeInTheDocument();
      expect(routerMock.replace).not.toHaveBeenCalled();
    });

    it('sin sesión guardada va al login', () => {
      renderReal();

      expect(routerMock.replace).toHaveBeenCalledWith('/login');
    });

    it('un manager guardado que entra a una ruta de creación va al listado', () => {
      saveSession(makeSession('manager'));

      renderReal('create');

      expect(routerMock.replace).toHaveBeenCalledWith('/products');
    });
  });
});
