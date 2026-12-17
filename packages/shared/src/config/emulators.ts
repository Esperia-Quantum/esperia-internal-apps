import type { Role } from '../types/roles.ts';
/**
 * Local Firebase emulator settings.
 * Ports must match `apps/firebase-backend/firebase.json`.
 */
export const EMULATOR_PROJECT_ID = 'demo-esperia';

export const EMULATOR_HOST = '127.0.0.1';

export const EMULATOR_PORTS = {
  ui: 4000,
  hub: 4400,
  auth: 9099,
  functions: 5001,
  firestore: 8080,
  storage: 9199,
} as const;

export const FUNCTIONS_REGION = 'us-central1';

/**
 * Fictional test accounts created by `npm run seed` (emulators only, never production).
 * Everyone is also an Employee (implied). The portal shows quick sign-in buttons for
 * these in emulator mode. Their directory/compensation data lives in scripts/seed.ts.
 */
export const EMULATOR_TEST_PASSWORD = 'password123';

export const EMULATOR_TEST_USERS = [
  { email: 'ethan@esperiaquantum.com', displayName: 'Ethan', roles: ['ceo'] },
  {
    email: 'nathan@esperiaquantum.com',
    displayName: 'Nathan',
    roles: ['ceo', 'org-admin', 'hr', 'accountant'],
  },
  { email: 'arjun@esperiaquantum.com', displayName: 'Arjun', roles: ['org-admin'] },
  { email: 'kavya@esperiaquantum.com', displayName: 'Kavya', roles: [] },
  { email: 'divya@esperiaquantum.com', displayName: 'Divya', roles: [] },
  { email: 'rahul@esperiaquantum.com', displayName: 'Rahul', roles: [] },
  { email: 'vikram@esperiaquantum.com', displayName: 'Vikram', roles: [] },
] as const satisfies readonly { email: string; displayName: string; roles: readonly Role[] }[];
