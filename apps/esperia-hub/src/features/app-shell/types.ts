import type { LucideIcon } from 'lucide-react';
import type { Permission } from '@esperia/shared';

export interface AppNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Match only this exact path, so an app's home isn't active on every page. */
  end?: boolean;
  /** Hidden from people without it. */
  permission?: Permission;
}

export interface AppNavSection {
  title: string;
  items: AppNavItem[];
}
