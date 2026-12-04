import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/components/AuthProvider';
import { saveSession } from '@/auth/session-storage';
import type { Action, Role } from '@/auth/types';
import { makeSession } from '@/testing/session-fixtures';
import { usePermissions } from './usePermissions';

const ACTIONS: Action[] = ['view', 'create', 'edit', 'delete'];

function wrapper({ children }: { children: ReactNode }): ReactNode {
  return <AuthProvider>{children}</AuthProvider>;
}

describe('usePermissions', () => {
  it.each(ACTIONS)('el admin puede %s', (action) => {
    saveSession(makeSession('admin'));

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.can(action)).toBe(true);
  });

  it('el manager solo puede ver', () => {
    saveSession(makeSession('manager'));

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(ACTIONS.filter((action) => result.current.can(action))).toEqual([
      'view',
    ]);
  });

  it('sin sesión no se puede nada', () => {
    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(ACTIONS.some((action) => result.current.can(action))).toBe(false);
  });

  it('expone el rol de la sesión', () => {
    saveSession(makeSession('manager'));

    const { result } = renderHook(() => usePermissions(), { wrapper });

    expect(result.current.role satisfies Role | null).toBe('manager');
  });
});
