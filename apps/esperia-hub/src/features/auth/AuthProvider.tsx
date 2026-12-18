import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  COLLECTIONS,
  COMPANY_EMAIL_DOMAIN,
  isCompanyEmail,
  normalizeRoles,
  permissionsFor,
  type Role,
  type UserProfile,
} from '@esperia/shared';

import { auth, db } from '@/lib/firebase';
import { AuthContext, type AuthState } from './auth-context';

const NOT_COMPANY = `Please sign in with your @${COMPANY_EMAIL_DOMAIN} Google account.`;

function describeError(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'auth/user-disabled') return `This account is disabled. ${NOT_COMPANY}`;
    if (error.code === 'auth/popup-closed-by-user') return 'Sign-in was cancelled.';
    return error.code.replace('auth/', '').replaceAll('-', ' ');
  }
  return 'Sign-in failed.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tokenIssuedAt = useRef(0);

  // Roles come from the `roles` custom claim in the ID token.
  useEffect(() => {
    return onIdTokenChanged(auth, async (nextUser) => {
      if (nextUser && !isCompanyEmail(nextUser.email)) {
        setError(NOT_COMPANY);
        await firebaseSignOut(auth);
        return;
      }
      setUser(nextUser);
      if (nextUser) {
        const token = await nextUser.getIdTokenResult();
        tokenIssuedAt.current = new Date(token.issuedAtTime).getTime();
        setRoles(normalizeRoles(token.claims['roles']));
      } else {
        tokenIssuedAt.current = 0;
        setRoles([]);
      }
      setLoading(false);
    });
  }, []);

  // ID tokens keep old claims for up to an hour. The backend bumps
  // users/{uid}.claimsUpdatedAt whenever roles change; refresh the token when that
  // is newer than the token we hold, so new roles apply within seconds.
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db, COLLECTIONS.users, user.uid), (snap) => {
      const updatedAt = (snap.data() as Partial<UserProfile> | undefined)?.claimsUpdatedAt;
      if (updatedAt && new Date(updatedAt).getTime() > tokenIssuedAt.current) {
        void user.getIdToken(true);
      }
    });
  }, [user]);

  const value = useMemo<AuthState>(() => {
    const permissions = permissionsFor(roles);
    return {
      user,
      roles,
      permissions,
      can: (permission) => permissions.has(permission),
      loading,
      error,
      signInWithGoogle: async () => {
        setError(null);
        const provider = new GoogleAuthProvider();
        // `hd` only pre-filters Google's account picker; rules enforce the domain.
        provider.setCustomParameters({ hd: COMPANY_EMAIL_DOMAIN, prompt: 'select_account' });
        try {
          await signInWithPopup(auth, provider);
        } catch (err) {
          setError(describeError(err));
        }
      },
      signInWithPassword: async (email, password) => {
        setError(null);
        try {
          await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
          setError(describeError(err));
        }
      },
      signOut: () => firebaseSignOut(auth),
    };
  }, [user, roles, loading, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
