import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import {
  COMPANY_EMAIL_DOMAIN,
  EMULATOR_TEST_PASSWORD,
  EMULATOR_TEST_USERS,
  EMPLOYEE_ROLE_LABEL,
  ROLE_LABELS,
} from '@esperia/shared';
import { Button } from '@esperia/shared-ux/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@esperia/shared-ux/components/ui/card';

import { useAuth } from '@/features/auth/auth-context';
import { usingEmulators } from '@/lib/firebase';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8h-4v3.1A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { user, error, signInWithGoogle, signInWithPassword } = useAuth();
  const location = useLocation();
  const [busy, setBusy] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/';
  if (user) return <Navigate to={from} replace />;

  async function run(key: string, action: () => Promise<void>) {
    setBusy(key);
    try {
      await action();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="bg-muted/40 flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Esperia Hub</CardTitle>
          <CardDescription>
            Sign in with your @{COMPANY_EMAIL_DOMAIN} Google account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            variant="outline"
            className="w-full"
            disabled={busy !== null}
            onClick={() => void run('google', signInWithGoogle)}
          >
            <GoogleIcon />
            {busy === 'google' ? 'Signing in…' : 'Sign in with Google'}
          </Button>
          {error && <p className="text-destructive text-sm">{error}</p>}

          {usingEmulators && (
            <div className="space-y-2 border-t pt-4">
              <p className="text-muted-foreground text-xs font-medium">
                Emulator mode: quick sign-in (run <code>npm run seed</code> first)
              </p>
              <div className="grid gap-1.5">
                {EMULATOR_TEST_USERS.map((u) => (
                  <Button
                    key={u.email}
                    variant="ghost"
                    size="sm"
                    className="h-auto justify-between py-1.5"
                    disabled={busy !== null}
                    onClick={() =>
                      void run(u.email, () => signInWithPassword(u.email, EMULATOR_TEST_PASSWORD))
                    }
                  >
                    <span>{u.displayName}</span>
                    <span className="text-muted-foreground text-xs">
                      {[EMPLOYEE_ROLE_LABEL, ...u.roles.map((r) => ROLE_LABELS[r])].join(' + ')}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
