import { render, screen } from '@testing-library/react';
import Link from 'next/link';
import { AuthProvider } from '@/components/AuthProvider';
import { PERMISSIONS } from '@/auth/permissions';
import { saveSession } from '@/auth/session-storage';
import type { Action, Role } from '@/auth/types';
import { makeSession } from '@/testing/session-fixtures';
import { Can } from './Can';

const ACTIONS: Action[] = ['view', 'create', 'edit', 'delete'];
const ROLES = [...PERMISSIONS.keys()];

function renderCan(action: Action, role?: Role): void {
  if (role) {
    saveSession(makeSession(role));
  }
  render(
    <AuthProvider>
      <Can action={action}>
        <button type="button">Acción {action}</button>
      </Can>
    </AuthProvider>,
  );
}

describe('Can', () => {
  describe.each(ROLES)('con el rol %s', (role) => {
    it.each(ACTIONS)(
      'la acción %s existe en la página solo si la tabla de permisos lo concede',
      (action) => {
        renderCan(action, role);

        const button = screen.queryByRole('button', {
          name: `Acción ${action}`,
        });
        if (PERMISSIONS.get(role)?.has(action)) {
          expect(button).toBeInTheDocument();
        } else {
          expect(button).not.toBeInTheDocument();
        }
      },
    );
  });

  it('sin permiso no deja rastro: ni el botón ni un contenedor oculto', () => {
    saveSession(makeSession('manager'));
    const { container } = render(
      <AuthProvider>
        <Can action="delete">
          <button type="button" disabled>
            Eliminar
          </button>
        </Can>
      </AuthProvider>,
    );

    expect(container).toBeEmptyDOMElement();
    expect(
      container.querySelector('[hidden], [style*="display: none"]'),
    ).toBeNull();
  });

  it.each(ACTIONS)('sin sesión no se muestra %s', (action) => {
    renderCan(action);

    expect(
      screen.queryByRole('button', { name: `Acción ${action}` }),
    ).not.toBeInTheDocument();
  });

  it('puede envolver varios elementos', () => {
    saveSession(makeSession('admin'));
    render(
      <AuthProvider>
        <Can action="edit">
          <Link href="/products/1/edit">Editar</Link>
          <button type="button">Eliminar</button>
        </Can>
      </AuthProvider>,
    );

    expect(screen.getByRole('link', { name: 'Editar' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Eliminar' }),
    ).toBeInTheDocument();
  });
});
