/**
 * Esperia Quantum roles. Stored in Firebase Auth custom claims as `{ roles: Role[] }`.
 * A user can hold several roles; their permissions are the union (see config/permissions.ts).
 *
 * Every company user is also an **Employee**. That role is implied: it is never stored in
 * claims, and its permissions are BASELINE_PERMISSIONS.
 */
export const ROLES = ['ceo', 'org-admin', 'hr', 'accountant'] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ceo: 'CEO',
  'org-admin': 'Org Admin',
  hr: 'HR',
  accountant: 'Accountant',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ceo: 'Read-only view of every module, including compensation and audit logs.',
  'org-admin': 'Manages user accounts and role assignments. No HR or finance data.',
  hr: 'Manages employee records, HR data and compensation.',
  accountant: 'Manages finance data and can view payroll.',
};

/** The implied role every company user has. */
export const EMPLOYEE_ROLE_LABEL = 'Employee';
export const EMPLOYEE_ROLE_DESCRIPTION =
  'Every company user. Employee directory and own profile. Implied, never stored in claims.';

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

/** Drop unknown values (including retired roles), remove duplicates, sort in ROLES order. */
export function normalizeRoles(value: unknown): Role[] {
  if (!Array.isArray(value)) return [];
  const set = new Set(value.filter(isRole));
  return ROLES.filter((r) => set.has(r));
}
