import type { ReactNode } from 'react';
import { LogOut, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { Badge } from '@esperia/shared-ux/components/ui/badge';

import { useAuth } from '@/features/auth/auth-context';
import { usePerson } from '@/features/auth/use-person';
import { UserChip } from '@/features/portal/UserChip';
import { usingEmulators } from '@/lib/firebase';
import { useTheme } from '@/lib/theme-context';

const iconButton =
  'text-muted-foreground hover:bg-muted hover:text-foreground rounded-xl p-2.5 transition-colors [&_svg]:size-[18px]';

export function PeopleTopBar({
  collapsed,
  onToggleCollapsed,
  menuButton,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  /** Opens the navigation drawer on small screens. */
  menuButton: ReactNode;
}) {
  const { signOut } = useAuth();
  const { name, roleLabel, photoUrl } = usePerson();
  const { theme, toggleTheme } = useTheme();
  const collapseLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  const themeLabel = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`;

  return (
    <header className="bg-background/85 sticky top-0 z-20 flex h-16 items-center gap-2 border-b px-4 backdrop-blur sm:px-6">
      {menuButton}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapseLabel}
        title={collapseLabel}
        className="text-muted-foreground hover:bg-muted hover:text-foreground hidden rounded-lg p-2 lg:block"
      >
        {collapsed ? (
          <PanelLeftOpen className="size-5" aria-hidden />
        ) : (
          <PanelLeftClose className="size-5" aria-hidden />
        )}
      </button>
      <div className="flex-1" />
      {usingEmulators && <Badge className="bg-purple-600 text-white">Emulator mode</Badge>}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={themeLabel}
        title={themeLabel}
        className={iconButton}
      >
        {theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
      </button>
      <div className="flex items-center gap-2 border-l pl-3">
        <UserChip name={name} subtitle={roleLabel} photoUrl={photoUrl} />
        <button
          type="button"
          onClick={() => void signOut()}
          aria-label="Sign out"
          title="Sign out"
          className={iconButton}
        >
          <LogOut aria-hidden />
        </button>
      </div>
    </header>
  );
}
