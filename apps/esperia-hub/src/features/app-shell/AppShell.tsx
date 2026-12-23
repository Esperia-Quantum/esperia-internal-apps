import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router';
import { Menu, X } from 'lucide-react';
import { cn } from '@esperia/shared-ux';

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
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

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

      {menuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
        >
          <div className="absolute inset-0 bg-black/55" onClick={closeMenu} aria-hidden />
          <aside className="bg-sidebar absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Close menu"
              autoFocus
              className="absolute top-4 right-3 rounded-lg p-1.5 text-white/70 hover:bg-white/10"
            >
              <X className="size-5" aria-hidden />
            </button>
            <AppSidebar
              appName={appName}
              sections={sections}
              onNavigate={() => setMenuOpen(false)}
            />
          </aside>
        </div>
      )}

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
            <button
              ref={menuButton}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="hover:bg-muted rounded-lg p-2 lg:hidden"
            >
              <Menu className="size-5" aria-hidden />
            </button>
          }
        />
        <main id="main" className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
