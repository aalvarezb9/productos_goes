'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { configureClient, resetClient } from '@/api/client';
import { notify } from '@/notifications/notification-store';
import { ROUTES } from '@/routes';
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
  type SignInCredentials,
} from '@/auth/auth-context';
import { roleFromToken } from '@/auth/jwt';
import { clearSession, loadSession, saveSession } from '@/auth/session-storage';
import type { Session } from '@/auth/types';

interface AuthState {
  status: AuthStatus;
  session: Session | null;
}

const LOADING: AuthState = { status: 'loading', session: null };
const ANONYMOUS: AuthState = { status: 'anonymous', session: null };

/**
 * Guarda la sesión y se la presta al cliente HTTP. `localStorage` se lee en un
 * efecto, después de montar, y no al renderizar: así el servidor y el primer
 * render del navegador coinciden (no hay desajuste de hidratación) y mientras
 * tanto el estado es `loading`.
 */
export function AuthProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const router = useRouter();
  const [state, setState] = useState<AuthState>(LOADING);
  // El cliente HTTP lee el token desde aquí: `signIn` lo actualiza al instante,
  // sin esperar al siguiente render.
  const sessionRef = useRef<Session | null>(null);

  const discardSession = useCallback((): void => {
    sessionRef.current = null;
    clearSession();
    setState(ANONYMOUS);
  }, []);

  useEffect(() => {
    const stored = loadSession();
    sessionRef.current = stored;
    configureClient({
      getToken: () => sessionRef.current?.token ?? null,
      // El cliente ya mostró el mensaje de la API en un toast.
      onUnauthorized: () => {
        discardSession();
        router.replace(ROUTES.login);
      },
    });
    // Leer localStorage solo es posible tras montar; por eso se actualiza el estado aquí.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(stored ? { status: 'authenticated', session: stored } : ANONYMOUS);
    return resetClient;
  }, [discardSession, router]);

  const signIn = useCallback(
    ({ token, username }: SignInCredentials): boolean => {
      const role = roleFromToken(token);
      if (!role) {
        notify.error('El token recibido no es válido');
        return false;
      }
      const session: Session = { token, username, role };
      sessionRef.current = session;
      saveSession(session);
      setState({ status: 'authenticated', session });
      notify.success('Sesión iniciada');
      return true;
    },
    [],
  );

  const signOut = useCallback((): void => {
    discardSession();
    notify.success('Sesión cerrada');
    router.replace(ROUTES.login);
  }, [discardSession, router]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut }),
    [state, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
