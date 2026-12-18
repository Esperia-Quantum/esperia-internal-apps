import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { COMPANY_EMAIL_DOMAIN } from '@esperia/shared';
import { cn } from '@esperia/shared-ux';
import { Button } from '@esperia/shared-ux/components/ui/button';

import { useAuth } from '@/features/auth/auth-context';
import { GoogleIcon } from '@/features/auth/GoogleIcon';
import { HandsHero } from '@/features/portal/HandsHero';
import { PortalHeader } from '@/features/portal/PortalHeader';
import { PORTAL_THEME, portalStyles as styles } from '@/features/portal/portal-theme';
import { usingEmulators } from '@/lib/firebase';

/** The shared sign-in page for Esperia's internal apps: Google single sign-on only. */
export function LoginPage() {
  const { user, error, signInWithGoogle } = useAuth();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  // The deep link that sent them here, or the app launcher.
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/';
  if (user) return <Navigate to={from} replace />;

  async function signIn() {
    setBusy(true);
    try {
      await signInWithGoogle();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn(PORTAL_THEME, styles.loginPage)}>
      <PortalHeader className={styles.loginHeader} />
      <HandsHero />

      <main className={cn(styles.container, styles.loginMain)}>
        <div className={styles.loginPanel}>
          <h1 className="font-brand text-2xl font-semibold">Sign in</h1>
          <p className="text-muted-foreground mt-1.5 text-sm">
            Use your @{COMPANY_EMAIL_DOMAIN} Google account.
          </p>

          {error && (
            <div
              role="alert"
              className="border-destructive/30 bg-destructive/10 text-destructive mt-6 rounded-xl border px-3.5 py-2.5 text-sm font-medium"
            >
              {error}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            className="border-foreground/15 bg-foreground/5 hover:bg-foreground/10 dark:bg-foreground/5 dark:hover:bg-foreground/10 mt-6 h-12 w-full rounded-full text-[15px] font-semibold"
            disabled={busy}
            onClick={() => void signIn()}
          >
            <GoogleIcon />
            {busy ? 'Signing in…' : 'Continue with Google'}
          </Button>

          {usingEmulators && (
            <p className="border-border text-muted-foreground mt-8 border-t pt-4 text-xs leading-relaxed">
              <strong className="text-foreground font-semibold">Emulator mode:</strong> for now,
              sign in only as a seeded test user (run <code>npm run seed</code> first). Continue
              with Google lists them.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
