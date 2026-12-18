import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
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
import { describeAuthError, NOT_COMPANY, NOT_VERIFIED } from './auth-errors';

/** Why a signed-in account may not use the apps, or null. Mirrors isCompanyUser() in the rules. */
function rejectionFor(user: User): string | null {
  if (!isCompanyEmail(user.email)) return NOT_COMPANY;
  if (!user.emailVerified) return NOT_VERIFIED;
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const tokenIssuedAt = useRef(0);

  // Roles come from the `roles` custom claim in the ID token.
  useEffect(() => {
    return onIdTokenChanged(auth, async (nextUser) => {
      const rejection = nextUser && rejectionFor(nextUser);
      if (rejection) {
        setError(rejection);
        await firebaseSignOut(auth);
        return;
      }
      setUser(nextUser);
      if (nextUser) {
        setSignedOut(false);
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
      signedOut,
      signInWithGoogle: async () => {
        setError(null);
        const provider = new GoogleAuthProvider();
        // `hd` only pre-filters Google's account picker; rules enforce the domain.
        provider.setCustomParameters({ hd: COMPANY_EMAIL_DOMAIN, prompt: 'select_account' });
        try {
          await signInWithPopup(auth, provider);
        } catch (err) {
          setError(describeAuthError(err));
        }
      },
      signOut: async () => {
        setSignedOut(true); // before the session ends, so RequireAuth sees it in the same render

        await firebaseSignOut(auth);
      },
    };
  }, [user, roles, loading, error, signedOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
