import { Banknote, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { ErpModuleId } from '@esperia/shared';

export const MODULE_ICONS: Record<ErpModuleId, LucideIcon> = {
  admins: ShieldCheck,
  finance: Banknote,
};
