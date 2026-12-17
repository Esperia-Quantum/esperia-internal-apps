import type { Permission } from './permissions.ts';

export type ErpModuleId = 'hr' | 'finance' | 'employees' | 'admins';

export interface ErpModule {
  id: ErpModuleId;
  label: string;
  description: string;
  /** Route segment under the portal root, e.g. `/hr`. */
  path: string;
  /** Permission needed to open the module. */
  requiredPermission: Permission;
}

export const ERP_MODULES: readonly ErpModule[] = [
  {
    id: 'employees',
    label: 'Employees',
    description: 'Company directory and employee records.',
    path: 'employees',
    requiredPermission: 'directory:read',
  },
  {
    id: 'hr',
    label: 'HR',
    description: 'Headcount, onboarding and leave management.',
    path: 'hr',
    requiredPermission: 'hr:read',
  },
  {
    id: 'finance',
    label: 'Finance',
    description: 'Payroll, expenses and budgets.',
    path: 'finance',
    requiredPermission: 'finance:read',
  },
  {
    id: 'admins',
    label: 'Admins',
    description: 'User accounts, roles and the audit log.',
    path: 'admins',
    requiredPermission: 'users:read',
  },
];

export function getModule(id: ErpModuleId): ErpModule {
  const found = ERP_MODULES.find((m) => m.id === id);
  if (!found) throw new Error(`Unknown ERP module: ${id}`);
  return found;
}
