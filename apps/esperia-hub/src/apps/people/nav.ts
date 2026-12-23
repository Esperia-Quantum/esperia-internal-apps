import { LayoutDashboard, Users } from 'lucide-react';

import type { AppNavSection } from '@/features/app-shell/types';

/** Sidebar sections. Documents, requests, reports and the rest are added as they migrate. */
export const PEOPLE_NAV: AppNavSection[] = [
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
