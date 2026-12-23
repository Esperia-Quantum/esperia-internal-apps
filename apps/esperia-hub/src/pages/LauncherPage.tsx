import { Link } from 'react-router';
import { LogOut, ShieldCheck } from 'lucide-react';
import { getAccessibleModules } from '@esperia/shared';
import { cn } from '@esperia/shared-ux';

import { useAuth } from '@/features/auth/auth-context';
import { usePerson } from '@/features/auth/use-person';
import { AppCard } from '@/features/portal/AppCard';
import { PortalHeader } from '@/features/portal/PortalHeader';
import { PORTAL_APPS } from '@/features/portal/portal-apps';
import { PORTAL_THEME, portalStyles as styles } from '@/features/portal/portal-theme';
import { UserChip } from '@/features/portal/UserChip';

/** After sign-in: everyone picks an internal app here. Always dark, like the sign-in page. */
export function LauncherPage() {
  const { user, roles, can, signOut } = useAuth();
  const { name, firstName, roleLabel, photoUrl } = usePerson();
  if (!user) return null; // RequireAuth only renders this page for a signed-in user

  const apps = PORTAL_APPS.filter((app) => !app.permission || can(app.permission));
  const hasAdminArea = getAccessibleModules(roles).length > 0;

  return (
    <div className={PORTAL_THEME}>
      <PortalHeader logoLinksHome>
        <UserChip name={name} subtitle={roleLabel} photoUrl={photoUrl} />
        {hasAdminArea && (
          <Link
            to="/admin"
            className="border-foreground/15 bg-foreground/5 hover:border-brand-teal-light/60 hover:bg-brand-teal-light/10 ml-1 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors"
          >
            <ShieldCheck className="size-4" aria-hidden />
            <span className="max-sm:sr-only">Admin</span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => void signOut()}
          className="border-foreground/15 bg-foreground/5 hover:border-brand-red-light/60 hover:bg-brand-red-light/10 ml-1 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors"
        >
          <LogOut className="size-4" aria-hidden />
          <span className="max-sm:sr-only">Sign out</span>
        </button>
      </PortalHeader>

      <main className={cn(styles.container, 'pt-8 pb-16 sm:pt-14')}>
        <h1 className="font-display text-[clamp(2.1rem,4.6vw,3.4rem)] leading-[1.06] font-extrabold tracking-[-0.02em]">
          <span className="text-brand-red-light block">Hi {firstName}.</span>
          <span className="text-brand-teal-light block">Where to today?</span>
        </h1>
        <p className="text-muted-foreground mt-3 text-[15px]">
          Pick an app. One sign-in works across all of them.
        </p>
        <ul
          role="list"
          className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-4 sm:mt-10"
        >
          {apps.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </ul>
      </main>
    </div>
  );
}
