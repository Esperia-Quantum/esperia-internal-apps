import { ERP_MODULES, getModule, type ErpModule, type ErpModuleId } from '../config/modules.ts';
import { hasPermission } from '../config/permissions.ts';
import type { Role } from '../types/roles.ts';

export function canAccessModule(roles: readonly Role[], moduleId: ErpModuleId): boolean {
  return hasPermission(roles, getModule(moduleId).requiredPermission);
}

export function getAccessibleModules(roles: readonly Role[]): ErpModule[] {
  return ERP_MODULES.filter((m) => hasPermission(roles, m.requiredPermission));
}
