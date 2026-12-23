import type { Permission } from './permissions.ts';

/** Sections of the hub's admin area (`/admin`). Each launcher app has its own navigation. */
export type ErpModuleId = 'admins' | 'finance';

export interface ErpModule {
  id: ErpModuleId;
  label: string;
  description: string;
  /** Route segment under the admin area, e.g. `users` for `/admin/users`. */
  path: string;
  /** Permission needed to open the module. */
  requiredPermission: Permission;
}

export const ERP_MODULES: readonly ErpModule[] = [
  {
    id: 'admins',
    label: 'Users & roles',
    description: 'User accounts, roles and the audit log.',
    path: 'users',
    requiredPermission: 'users:read',
  },
  {
    id: 'finance',
    label: 'Finance',
    description: 'Payroll, expenses and budgets.',
    path: 'finance',
    requiredPermission: 'finance:read',
  },
];

export function getModule(id: ErpModuleId): ErpModule {
  const found = ERP_MODULES.find((m) => m.id === id);
  if (!found) throw new Error(`Unknown ERP module: ${id}`);
  return found;
}
