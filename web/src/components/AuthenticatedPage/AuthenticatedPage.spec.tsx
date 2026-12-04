import { render, screen } from '@testing-library/react';
import { saveSession } from '@/auth/session-storage';
import type { Action, Role } from '@/auth/types';
import { AuthProvider } from '@/components/AuthProvider';
import { routerMock } from '@/testing/mock-next-navigation';
import { makeSession } from '@/testing/session-fixtures';
import { AuthenticatedPage } from './AuthenticatedPage';

function renderPage(options: { role?: Role; action?: Action } = {}): void {
  if (options.role) {
    saveSession(makeSession(options.role));
  }
  render(
    <AuthProvider>
      <AuthenticatedPage title="Productos" action={options.action}>
        <p>Contenido de la pantalla</p>
      </AuthenticatedPage>
    </AuthProvider>,
  );
}

describe('AuthenticatedPage', () => {
  it('con sesión muestra la barra superior, el título y el contenido', () => {
    renderPage({ role: 'admin' });

    expect(screen.getByRole('navigation')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Productos' }),
    ).toBeVisible();
    expect(screen.getByText('Contenido de la pantalla')).toBeVisible();
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it('el título es el único encabezado principal de la pantalla', () => {
    renderPage({ role: 'manager' });

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('sin sesión lleva al login y no muestra nada de la pantalla', () => {
    renderPage();

    expect(routerMock.replace).toHaveBeenCalledWith('/login');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Contenido de la pantalla'),
    ).not.toBeInTheDocument();
  });

  it('con la acción requerida deja pasar a quien la tiene', () => {
    renderPage({ role: 'admin', action: 'create' });

    expect(screen.getByText('Contenido de la pantalla')).toBeVisible();
  });

  it('con la acción requerida lleva al listado a quien no la tiene, sin mostrar nada', () => {
    renderPage({ role: 'manager', action: 'create' });

    expect(routerMock.replace).toHaveBeenCalledWith('/products');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Contenido de la pantalla'),
    ).not.toBeInTheDocument();
  });
});
