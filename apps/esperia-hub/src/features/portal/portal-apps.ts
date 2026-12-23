import { Clock, Laptop, Receipt, SquareKanban, Users, type LucideIcon } from 'lucide-react';
import type { Permission } from '@esperia/shared';

export interface PortalApp {
  id: 'people' | 'timesheet' | 'invoice' | 'board' | 'assets';
  name: string;
  tag: string;
  blurb: string;
  icon: LucideIcon;
  /** CSS colour for the icon, link and hover accents. */
  accent: string;
  /** In-app route. Apps without one are not available yet. */
  to?: string;
  /** Only people with this permission see the card. */
  permission?: Permission;
}

/** The internal apps offered on the launcher, in display order. */
export const PORTAL_APPS: readonly PortalApp[] = [
  {
    id: 'people',
    name: 'Esperia People',
    tag: 'HR',
    blurb: 'Your profile, documents and HR requests in one place.',
    icon: Users,
    accent: 'var(--brand-red-light)',
    to: '/dashboard',
  },
  {
    id: 'timesheet',
    name: 'Timesheet',
    tag: 'Time',
    blurb: 'Log your hours and see where the week went.',
    icon: Clock,
    accent: 'var(--brand-teal-light)',
  },
  {
    id: 'invoice',
    name: 'Invoice',
    tag: 'Finance',
    blurb: 'Create, send and follow up on client invoices.',
    icon: Receipt,
    accent: 'var(--brand-coral)',
  },
  {
    id: 'board',
    name: 'Board',
    tag: 'Projects',
    blurb: 'Plan work together on boards, lists and cards.',
    icon: SquareKanban,
    accent: 'var(--brand-blue-light)',
  },
  {
    id: 'assets',
    name: 'Asset Management',
    tag: 'IT',
    blurb: 'Track company devices, who has them and their handover sign-offs.',
    icon: Laptop,
    accent: 'var(--brand-amber-light)',
    permission: 'assets:read',
  },
];
