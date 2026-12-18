import { createContext, useContext } from 'react';
import type { User } from 'firebase/auth';
import type { Permission, Role } from '@esperia/shared';

export interface AuthState {
  user: User | null;
  /** Roles from the `roles` custom claim. Empty = baseline (directory) access only. */
  roles: Role[];
  permissions: ReadonlySet<Permission>;
  can: (permission: Permission) => boolean;
  loading: boolean;
  /** Set when a sign-in was rejected (e.g. not a company account). */
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  /** Emulator only: quick sign-in for seeded test users. */
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
