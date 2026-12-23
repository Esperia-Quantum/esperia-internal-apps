import { LayoutDashboard, Users, type LucideIcon } from 'lucide-react';
import type { Permission } from '@esperia/shared';

export interface PeopleNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Match only this exact path, so the dashboard isn't active on every People page. */
  end?: boolean;
  permission?: Permission;
}

export interface PeopleNavSection {
  title: string;
  items: PeopleNavItem[];
}

/** Sidebar sections. Documents, requests, reports and the rest are added as they migrate. */
export const PEOPLE_NAV: PeopleNavSection[] = [
  {
    title: 'Overview',
    items: [{ to: '/people', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'People',
    items: [
      { to: '/people/employees', label: 'Employees', icon: Users, permission: 'directory:read' },
    ],
  },
];
