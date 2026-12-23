import { Link, NavLink } from 'react-router';
import { LayoutGrid, type LucideIcon } from 'lucide-react';
import { cn } from '@esperia/shared-ux';

import { useAuth } from '@/features/auth/auth-context';
import type { AppNavSection } from './types';

interface SidebarLinkProps {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}

function SidebarLink({ to, label, icon: Icon, end, collapsed, onNavigate }: SidebarLinkProps) {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-3 rounded-xl py-2.5 text-[14px] font-medium transition-colors [&_svg]:size-[18px] [&_svg]:shrink-0',
            collapsed ? 'justify-center px-0' : 'px-3',
            isActive
              ? 'bg-sidebar-accent [&_svg]:text-sidebar-highlight text-white'
              : 'text-sidebar-foreground hover:bg-white/5 hover:text-white',
          )
        }
      >
        <Icon aria-hidden />
        {!collapsed && label}
      </NavLink>
    </li>
  );
}

/** An app's navigation: brand logo, its sections, and a way back to the launcher. */
export function AppSidebar({
  appName,
  sections,
  collapsed = false,
  onNavigate,
}: {
  appName: string;
  sections: readonly AppNavSection[];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { can } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className={cn('pt-6 pb-5', collapsed ? 'flex justify-center' : 'px-5')}>
        <Link
          to="/"
          onClick={onNavigate}
          aria-label="Esperia Quantum: all apps"
          className="inline-flex rounded-lg"
        >
          {collapsed ? (
            <img src="/favicon.svg" alt="" width={28} height={32} className="w-7" />
          ) : (
            <img
              src="/brand/logo-horizontal-dark.svg"
              alt=""
              width={1067}
              height={240}
              className="h-auto w-[150px] select-none"
              draggable={false}
            />
          )}
        </Link>
      </div>
      <nav aria-label={appName} className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
        {sections.map((section) => {
          const items = section.items.filter((i) => !i.permission || can(i.permission));
          if (items.length === 0) return null;
          return (
            <div key={section.title}>
              {collapsed ? (
                <div aria-hidden className="border-sidebar-border mx-3 mb-2 border-t" />
              ) : (
                <p className="text-sidebar-muted mb-2 px-3 text-[11px] font-bold tracking-widest uppercase">
                  {section.title}
                </p>
              )}
              <ul className="space-y-1">
                {items.map((item) => (
                  <SidebarLink
                    key={item.to}
                    {...item}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      <ul className="border-sidebar-border space-y-1 border-t p-3">
        <SidebarLink
          to="/"
          end
          label="All apps"
          icon={LayoutGrid}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      </ul>
    </div>
  );
}
