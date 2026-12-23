import { Banknote, ShieldCheck, type LucideIcon } from 'lucide-react';
import { ERP_MODULES, type ErpModuleId } from '@esperia/shared';

import type { AppNavSection } from '@/features/app-shell/types';

const MODULE_ICONS: Record<ErpModuleId, LucideIcon> = {
  admins: ShieldCheck,
  finance: Banknote,
};

/** One sidebar section listing the admin area's modules. */
export const ADMIN_NAV: AppNavSection[] = [
  {
    title: 'Admin',
    items: ERP_MODULES.map((m) => ({
      to: `/admin/${m.path}`,
      label: m.label,
      icon: MODULE_ICONS[m.id],
      permission: m.requiredPermission,
    })),
  },
];
