import type { Role } from '../types/roles.ts';

/**
 * Permissions the app checks. UI code should check permissions, never role names.
 *
 * KEEP IN SYNC with apps/firebase-backend/firestore.rules (rules cannot import code);
 * `npm run test:rules` verifies the rules match this table.
 */
export const PERMISSIONS = [
  'directory:read',
  'employees:write',
  'compensation:read',
  'compensation:write',
  'hr:read',
  'hr:write',
  'finance:read',
  'finance:write',
  'users:read',
  'users:manage-roles',
  'audit:read',
  'assets:read',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Permissions of the implied Employee role: every signed-in company user has them. */
export const BASELINE_PERMISSIONS: readonly Permission[] = ['directory:read'];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ceo: ['compensation:read', 'hr:read', 'finance:read', 'users:read', 'audit:read', 'assets:read'],
  'org-admin': ['users:read', 'users:manage-roles', 'audit:read', 'assets:read'],
  hr: ['employees:write', 'compensation:read', 'compensation:write', 'hr:read', 'hr:write'],
  accountant: ['compensation:read', 'finance:read', 'finance:write'],
};

/** Union of the Employee baseline and every role's permissions. */
export function permissionsFor(roles: readonly Role[]): Set<Permission> {
  const result = new Set<Permission>(BASELINE_PERMISSIONS);
  for (const role of roles) for (const p of ROLE_PERMISSIONS[role]) result.add(p);
  return result;
}

export function hasPermission(roles: readonly Role[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}
