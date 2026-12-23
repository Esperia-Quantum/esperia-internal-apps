// Security rules tests. Runs inside dedicated Firestore + Storage emulators
// (firebase.test.json: separate ports and project, so it is safe while dev emulators run):
//   npm run test:rules
//
// The permission matrix is generated from ROLE_PERMISSIONS in @esperia/shared, so the
// rules are verified against the same table the app uses.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadString } from 'firebase/storage';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  COLLECTIONS,
  PROFILE_RECORDS,
  PROFILE_STATUSES,
  ROLES,
  hasPermission,
  type EmployeeProfileSummary,
  type Permission,
  type Role,
} from '@esperia/shared';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let env: RulesTestEnvironment;

/** `firebase emulators:exec` exports the running emulators' addresses and project. */
function emulatorAddress(variable: string) {
  const value = process.env[variable];
  if (!value) throw new Error(`${variable} is not set. Run the tests with: npm run test:rules`);
  const [host, port] = value.split(':');
  return { host: host!, port: Number(port) };
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: process.env.GCLOUD_PROJECT ?? 'demo-esperia-rules-test',
    firestore: {
      rules: readFileSync(path.join(root, 'firestore.rules'), 'utf8'),
      ...emulatorAddress('FIRESTORE_EMULATOR_HOST'),
    },
    storage: {
      rules: readFileSync(path.join(root, 'storage.rules'), 'utf8'),
      ...emulatorAddress('FIREBASE_STORAGE_EMULATOR_HOST'),
    },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, COLLECTIONS.employees, 'e1'), { firstName: 'Test' });
    await setDoc(doc(db, COLLECTIONS.compensation, 'e1'), { salary: 1 });
    await setDoc(doc(db, COLLECTIONS.employeeProfiles, 'e1'), { status: 'draft' });
    await setDoc(doc(db, 'hr/policies'), { x: 1 });
    await setDoc(doc(db, 'finance/budget'), { x: 1 });
    await setDoc(doc(db, COLLECTIONS.users, 'someone-else'), { roles: [] });
    await setDoc(doc(db, COLLECTIONS.auditLogs, 'a1'), { action: 'roles.updated' });
  });
});

function dbAs(roles: Role[] | null, overrides: Record<string, unknown> = {}) {
  const uid = `user-${roles?.join('-') || 'none'}`;
  return env
    .authenticatedContext(uid, {
      email: `${uid}@esperiaquantum.com`,
      email_verified: true,
      ...(roles ? { roles } : {}),
      ...overrides,
    })
    .firestore();
}

type Db = ReturnType<typeof dbAs>;

/** How each permission is exercised against the rules. */
const CHECKS: Partial<Record<Permission, (db: Db) => Promise<unknown>>> = {
  'directory:read': (db) => getDoc(doc(db, COLLECTIONS.employees, 'e1')),
  'employees:write': (db) => setDoc(doc(db, COLLECTIONS.employees, 'e1'), { title: 'x' }),
  'compensation:read': (db) => getDoc(doc(db, COLLECTIONS.compensation, 'e1')),
  'compensation:write': (db) => setDoc(doc(db, COLLECTIONS.compensation, 'e1'), { salary: 2 }),
  'hr:read': (db) => getDoc(doc(db, 'hr/policies')),
  'hr:write': (db) => setDoc(doc(db, 'hr/policies'), { x: 2 }),
  'finance:read': (db) => getDoc(doc(db, 'finance/budget')),
  'finance:write': (db) => setDoc(doc(db, 'finance/budget'), { x: 2 }),
  'users:read': (db) => getDoc(doc(db, COLLECTIONS.users, 'someone-else')),
  'audit:read': (db) => getDoc(doc(db, COLLECTIONS.auditLogs, 'a1')),
  // users:manage-roles is enforced by the setUserRoles function, not rules.
  // assets:read only shows the launcher card; the asset app enforces its own access.
};

const VALID_PROFILE = {
  employeeId: 'e1',
  status: 'submitted',
  completion: 80,
  dateOfBirth: '1990-05-01',
  missingRecords: ['nominee'],
  pendingDocuments: 1,
  updatedAt: '2026-12-23T00:00:00.000Z',
} satisfies EmployeeProfileSummary;

const SUBJECTS: { name: string; roles: Role[] }[] = [
  ...ROLES.map((r) => ({ name: r, roles: [r] })),
  { name: 'employee only (no roles)', roles: [] },
  { name: 'ceo + org-admin + hr + accountant', roles: ['ceo', 'org-admin', 'hr', 'accountant'] },
  { name: 'hr + accountant', roles: ['hr', 'accountant'] },
];

describe('permission matrix matches ROLE_PERMISSIONS', () => {
  for (const subject of SUBJECTS) {
    describe(subject.name, () => {
      for (const [permission, check] of Object.entries(CHECKS) as [
        Permission,
        (db: Db) => Promise<unknown>,
      ][]) {
        const allowed = hasPermission(subject.roles, permission);
        it(`${allowed ? 'can' : 'cannot'} ${permission}`, async () => {
          const db = dbAs(subject.roles);
          await (allowed ? assertSucceeds(check(db)) : assertFails(check(db)));
        });
      }
    });
  }
});

describe('employeeProfiles follow hr:read and hr:write', () => {
  for (const subject of SUBJECTS) {
    const canRead = hasPermission(subject.roles, 'hr:read');
    const canWrite = hasPermission(subject.roles, 'hr:write');
    it(`${subject.name}: ${canRead ? 'can' : 'cannot'} read, ${canWrite ? 'can' : 'cannot'} write`, async () => {
      const db = dbAs(subject.roles);
      const profile = doc(db, COLLECTIONS.employeeProfiles, 'e1');
      await (canRead ? assertSucceeds(getDoc(profile)) : assertFails(getDoc(profile)));
      const write = setDoc(profile, VALID_PROFILE);
      await (canWrite ? assertSucceeds(write) : assertFails(write));
    });
  }
  it('non-company emails cannot read them, even with hr', async () => {
    const db = dbAs(['hr'], { email: 'someone@gmail.com' });
    await assertFails(getDoc(doc(db, COLLECTIONS.employeeProfiles, 'e1')));
  });
});

describe('employeeProfiles must match EmployeeProfileSummary', () => {
  const writeAsHr = (data: Record<string, unknown>) =>
    setDoc(doc(dbAs(['hr']), COLLECTIONS.employeeProfiles, 'e1'), data);
  const { dateOfBirth: _optional, ...withoutDateOfBirth } = VALID_PROFILE;

  it('accepts a complete profile, with or without a date of birth', async () => {
    await assertSucceeds(writeAsHr(VALID_PROFILE));
    await assertSucceeds(writeAsHr(withoutDateOfBirth));
  });
  it('accepts every status and record the app knows', async () => {
    for (const status of PROFILE_STATUSES) {
      await assertSucceeds(writeAsHr({ ...VALID_PROFILE, status }));
    }
    await assertSucceeds(writeAsHr({ ...VALID_PROFILE, missingRecords: [...PROFILE_RECORDS] }));
  });
  const invalid: [string, Record<string, unknown>][] = [
    ['a missing field', { status: 'verified' }],
    ['an unknown field', { ...VALID_PROFILE, salary: 1 }],
    ['another employee id', { ...VALID_PROFILE, employeeId: 'e2' }],
    ['an unknown status', { ...VALID_PROFILE, status: 'approved' }],
    ['completion over 100', { ...VALID_PROFILE, completion: 101 }],
    ['completion as text', { ...VALID_PROFILE, completion: '50' }],
    ['an unknown record', { ...VALID_PROFILE, missingRecords: ['passport'] }],
    ['negative pending documents', { ...VALID_PROFILE, pendingDocuments: -1 }],
    ['a non-text date of birth', { ...VALID_PROFILE, dateOfBirth: 19900101 }],
  ];
  for (const [label, data] of invalid) {
    it(`rejects ${label}`, async () => {
      await assertFails(writeAsHr(data));
    });
  }
});

describe('always denied for clients', () => {
  it('nobody writes users/*, even an org admin', async () => {
    await assertFails(
      setDoc(doc(dbAs(['org-admin']), COLLECTIONS.users, 'someone-else'), { roles: ['ceo'] }),
    );
  });
  it('nobody writes auditLogs/*', async () => {
    await assertFails(setDoc(doc(dbAs(['org-admin', 'ceo']), COLLECTIONS.auditLogs, 'a2'), {}));
    await assertFails(deleteDoc(doc(dbAs(['org-admin']), COLLECTIONS.auditLogs, 'a1')));
  });
  it('unknown collections are denied', async () => {
    await assertFails(getDoc(doc(dbAs(['ceo']), 'secrets/x')));
  });
});

describe('company accounts only', () => {
  it('a user can read their own profile', async () => {
    const db = dbAs([]);
    await assertSucceeds(getDoc(doc(db, COLLECTIONS.users, 'user-none')));
  });
  it('a user with no roles claim at all still gets the directory', async () => {
    await assertSucceeds(getDoc(doc(dbAs(null), COLLECTIONS.employees, 'e1')));
  });
  it('signed-out users are denied', async () => {
    await assertFails(
      getDoc(doc(env.unauthenticatedContext().firestore(), COLLECTIONS.employees, 'e1')),
    );
  });
  it('non-company emails are denied, even with roles', async () => {
    const db = dbAs(['ceo', 'hr'], { email: 'someone@gmail.com' });
    await assertFails(getDoc(doc(db, COLLECTIONS.employees, 'e1')));
    await assertFails(getDoc(doc(db, COLLECTIONS.compensation, 'e1')));
  });
  it('look-alike domains are denied', async () => {
    const db = dbAs(['hr'], { email: 'x@esperiaquantum.com.evil.io' });
    await assertFails(getDoc(doc(db, COLLECTIONS.employees, 'e1')));
  });
  it('unverified company emails are denied', async () => {
    const db = dbAs(['hr'], { email_verified: false });
    await assertFails(getDoc(doc(db, COLLECTIONS.employees, 'e1')));
  });
});

describe('storage', () => {
  const storageAs = (roles: Role[], uid = 'u1') =>
    env
      .authenticatedContext(uid, {
        email: `${uid}@esperiaquantum.com`,
        email_verified: true,
        roles,
      })
      .storage();

  it('hr can upload employee documents', async () => {
    await assertSucceeds(uploadString(ref(storageAs(['hr']), 'employees/e1/contract.txt'), 'x'));
  });
  it('org-admin and employees cannot upload employee documents', async () => {
    await assertFails(
      uploadString(ref(storageAs(['org-admin']), 'employees/e1/contract.txt'), 'x'),
    );
    await assertFails(uploadString(ref(storageAs([]), 'employees/e1/contract.txt'), 'x'));
  });
  it('users can upload to their own folder only', async () => {
    await assertSucceeds(uploadString(ref(storageAs([], 'u1'), 'users/u1/avatar.txt'), 'x'));
    await assertFails(uploadString(ref(storageAs([], 'u1'), 'users/u2/avatar.txt'), 'x'));
  });
});
