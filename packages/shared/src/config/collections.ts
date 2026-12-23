/** Firestore collection names. Keep in sync with firestore.rules. */
export const COLLECTIONS = {
  users: 'users',
  employees: 'employees',
  compensation: 'compensation',
  employeeProfiles: 'employeeProfiles',
  auditLogs: 'auditLogs',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
