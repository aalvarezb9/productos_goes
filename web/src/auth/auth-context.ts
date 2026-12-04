import { createContext } from 'react';
import type { Session } from './types';

/** `loading` mientras se lee `localStorage` tras montar: no se muestra el login por un instante. */
export type AuthStatus = 'loading' | 'anonymous' | 'authenticated';

export interface SignInCredentials {
  token: string;
  username: string;
}

export interface AuthContextValue {
  status: AuthStatus;
  session: Session | null;
  /** Guarda la sesión con el rol leído del token. `false` si el token no lleva un rol válido. */
  signIn: (credentials: SignInCredentials) => boolean;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
