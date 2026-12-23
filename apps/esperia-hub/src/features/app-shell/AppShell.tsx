import { useLayoutEffect, useState } from 'react';
import { Outlet } from 'react-router';
import { Menu } from 'lucide-react';
import { cn } from '@esperia/shared-ux';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@esperia/shared-ux/components/ui/sheet';

import { useTheme } from '@/lib/theme-context';
import { AppSidebar } from './AppSidebar';
import { AppTopBar } from './AppTopBar';
import type { AppNavSection } from './types';

const COLLAPSED_KEY = 'esperia.sidebar';

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'collapsed';
  } catch {
    return false;
  }
}

/** Applies the brand palette and theme to the whole page, so dialogs and toasts match too. */
function usePageTheme() {
  const { theme } = useTheme();
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add('brand-app', 'font-brand');
    root.classList.toggle('dark', theme === 'dark');
    return () => root.classList.remove('brand-app', 'font-brand', 'dark');
  }, [theme]);
}

/**
 * The layout every launcher app shares: brand sidebar with the app's own navigation (collapsible on
 * desktop, a drawer on small screens), top bar with theme switch and sign-out, and the brand theme.
 */
export function AppShell({
  appName,
  sections,
}: {
  appName: string;
  sections: readonly AppNavSection[];
}) {
  usePageTheme();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleCollapsed = () =>
    setCollapsed((current) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, current ? 'expanded' : 'collapsed');
      } catch {
        // The choice then lasts only for this visit.
      }
      return !current;
    });

  return (
    // The Sheet (Radix Dialog) traps focus while the phone menu is open, closes on Escape and
    // returns focus to the menu button.
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <div className="bg-background text-foreground min-h-dvh">
        <a
          href="#main"
          className="focus:bg-card sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:px-3 focus:py-2 focus:text-sm focus:font-semibold"
        >
          Skip to content
        </a>

        <aside
          className={cn(
            'bg-sidebar fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 motion-reduce:transition-none lg:block',
            collapsed ? 'w-[76px]' : 'w-64',
          )}
        >
          <AppSidebar appName={appName} sections={sections} collapsed={collapsed} />
        </aside>

        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="bg-sidebar text-sidebar-foreground w-72 max-w-[85vw] gap-0 border-none p-0 sm:max-w-[85vw] lg:hidden"
        >
          <SheetTitle className="sr-only">{appName} navigation</SheetTitle>
          <AppSidebar appName={appName} sections={sections} onNavigate={() => setMenuOpen(false)} />
        </SheetContent>

        <div
          className={cn(
            'transition-[padding] duration-200 motion-reduce:transition-none',
            collapsed ? 'lg:pl-[76px]' : 'lg:pl-64',
          )}
        >
          <AppTopBar
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            menuButton={
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="hover:bg-muted rounded-lg p-2 lg:hidden"
                >
                  <Menu className="size-5" aria-hidden />
                </button>
              </SheetTrigger>
            }
          />
          <main id="main" className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </Sheet>
  );
}
