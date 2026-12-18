import { Banknote, LayoutDashboard, ShieldCheck, UserRoundCog, Users } from 'lucide-react';
import type { ErpModuleId } from '@esperia/shared';

export const MODULE_ICONS: Record<ErpModuleId, typeof Users> = {
  employees: Users,
  hr: UserRoundCog,
  finance: Banknote,
  admins: ShieldCheck,
};

export const DashboardIcon = LayoutDashboard;
