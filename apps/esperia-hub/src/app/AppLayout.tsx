import { Link, NavLink, Outlet } from 'react-router';
import { LayoutGrid, LogOut } from 'lucide-react';
import { EMPLOYEE_ROLE_LABEL, getAccessibleModules, ROLE_LABELS } from '@esperia/shared';
import { Badge } from '@esperia/shared-ux/components/ui/badge';
import { Button } from '@esperia/shared-ux/components/ui/button';
import { cn } from '@esperia/shared-ux';

import { useAuth } from '@/features/auth/auth-context';
import { usingEmulators } from '@/lib/firebase';
import { DashboardIcon, MODULE_ICONS } from './nav';
import styles from './AppLayout.module.scss';

export function AppLayout() {
  const { user, roles, signOut } = useAuth();
  const modules = getAccessibleModules(roles);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(styles.navLink, isActive && styles.active);

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link to="/" className={styles.brand} title="All apps">
          <img src="/favicon.svg" alt="" className="size-6 object-contain" />
          Esperia Hub
        </Link>
        <NavLink to="/dashboard" end className={linkClass}>
          <DashboardIcon /> Dashboard
        </NavLink>
        {modules.map((m) => {
          const Icon = MODULE_ICONS[m.id];
          return (
            <NavLink key={m.id} to={`/${m.path}`} className={linkClass}>
              <Icon /> {m.label}
            </NavLink>
          );
        })}
        <Link to="/" className={cn(styles.navLink, 'mt-auto')}>
          <LayoutGrid /> All apps
        </Link>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className={styles.header}>
          <div className="flex items-center gap-2">
            {usingEmulators && <Badge className="bg-purple-600 text-white">Emulator mode</Badge>}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground hidden lg:inline">{user?.email}</span>
            <div className="flex flex-wrap gap-1">
              <Badge variant="outline">{EMPLOYEE_ROLE_LABEL}</Badge>
              {roles.map((r) => (
                <Badge key={r} variant="secondary">
                  {ROLE_LABELS[r]}
                </Badge>
              ))}
            </div>
            {/* Leaves the hub but stays signed in; Sign out ends the session for every app. */}
            <Button asChild variant="ghost" size="sm">
              <Link to="/">
                <LayoutGrid /> All apps
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              <LogOut /> Sign out
            </Button>
          </div>
        </header>
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
