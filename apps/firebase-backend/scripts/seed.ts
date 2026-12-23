// Seeds the local emulators with test users (several roles each) and sample employees.
// Usage: npm run seed   (emulators must be running: npm run dev)
import chalk from 'chalk';
import {
  COLLECTIONS,
  EMULATOR_HOST,
  EMULATOR_PORTS,
  EMULATOR_PROJECT_ID,
  EMULATOR_TEST_PASSWORD,
  EMULATOR_TEST_USERS,
  COUNTRIES,
  EMPLOYEE_ROLE_LABEL,
  ROLE_LABELS,
  type Employee,
  type EmployeeCompensation,
  type EmployeeProfileSummary,
  type UserProfile,
} from '@esperia/shared';

// Must be set before firebase-admin is initialised. Never point this at production.
process.env.FIRESTORE_EMULATOR_HOST = `${EMULATOR_HOST}:${EMULATOR_PORTS.firestore}`;
process.env.FIREBASE_AUTH_EMULATOR_HOST = `${EMULATOR_HOST}:${EMULATOR_PORTS.auth}`;

const { initializeApp } = await import('firebase-admin/app');
const { getAuth } = await import('firebase-admin/auth');
const { getFirestore } = await import('firebase-admin/firestore');

const app = initializeApp({ projectId: EMULATOR_PROJECT_ID });
const auth = getAuth(app);
const db = getFirestore(app);

/** ISO date `days` from today, `yearsAgo` years back, so relative mock data stays current. */
function isoDate(days: number, yearsAgo = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setFullYear(date.getFullYear() - yearsAgo);
  return date.toISOString().slice(0, 10);
}

type MockProfile = Omit<EmployeeProfileSummary, 'employeeId' | 'updatedAt'>;

/**
 * Directory + compensation data for each test user (matched by email), plus a mock profile
 * summary for the People dashboard. Kept here, not in @esperia/shared, so salaries never end up
 * in the portal bundle.
 */
const EMPLOYEES: (Employee & { salary: number; profile: MockProfile })[] = [
  {
    id: 'emp-001',
    firstName: 'Ethan',
    email: 'ethan@esperiaquantum.com',
    title: 'Chief Executive Officer',
    department: 'Leadership',
    gender: 'male',
    country: 'US',
    status: 'active',
    joinedOn: '2019-01-07',
    employmentType: 'full-time',
    salary: 250000,
    profile: {
      status: 'verified',
      completion: 100,
      dateOfBirth: isoDate(12, 44),
      missingRecords: [],
      pendingDocuments: 0,
    },
  },
  {
    id: 'emp-002',
    firstName: 'Nathan',
    email: 'nathan@esperiaquantum.com',
    title: 'Co-founder & Chief Operating Officer',
    department: 'Leadership',
    gender: 'male',
    country: 'US',
    status: 'active',
    joinedOn: '2019-01-07',
    employmentType: 'full-time',
    salary: 230000,
    profile: {
      status: 'verified',
      completion: 95,
      dateOfBirth: '1982-03-14',
      missingRecords: [],
      pendingDocuments: 0,
    },
  },
  {
    id: 'emp-003',
    firstName: 'Arjun',
    email: 'arjun@esperiaquantum.com',
    title: 'Engineering Lead',
    department: 'Engineering',
    gender: 'male',
    country: 'IN',
    status: 'active',
    joinedOn: '2020-03-02',
    employmentType: 'full-time',
    salary: 4200000,
    profile: {
      status: 'submitted',
      completion: 85,
      dateOfBirth: isoDate(3, 34),
      missingRecords: ['nominee'],
      pendingDocuments: 1,
    },
  },
  {
    id: 'emp-004',
    firstName: 'Kavya',
    email: 'kavya@esperiaquantum.com',
    title: 'Product Designer',
    department: 'Design',
    gender: 'female',
    country: 'IN',
    status: 'active',
    joinedOn: '2022-06-13',
    employmentType: 'full-time',
    salary: 1800000,
    profile: {
      status: 'changes-requested',
      completion: 60,
      dateOfBirth: '1996-11-02',
      missingRecords: ['pan', 'bank'],
      pendingDocuments: 2,
    },
  },
  {
    id: 'emp-005',
    firstName: 'Divya',
    email: 'divya@esperiaquantum.com',
    title: 'Operations Executive',
    department: 'Operations',
    gender: 'female',
    country: 'IN',
    status: 'active',
    joinedOn: '2023-01-16',
    employmentType: 'contract',
    salary: 1200000,
    profile: {
      status: 'draft',
      completion: 35,
      dateOfBirth: '1998-07-21',
      missingRecords: ['aadhaar', 'pan', 'bank', 'emergency-contact', 'nominee'],
      pendingDocuments: 0,
    },
  },
  {
    id: 'emp-006',
    firstName: 'Rahul',
    email: 'rahul@esperiaquantum.com',
    title: 'Software Engineer',
    department: 'Engineering',
    gender: 'male',
    country: 'IN',
    status: 'active',
    joinedOn: '2022-09-05',
    employmentType: 'full-time',
    salary: 1600000,
    profile: {
      status: 'submitted',
      completion: 80,
      dateOfBirth: '1995-01-30',
      missingRecords: ['emergency-contact'],
      pendingDocuments: 1,
    },
  },
  {
    id: 'emp-007',
    firstName: 'Vikram',
    email: 'vikram@esperiaquantum.com',
    title: 'QA Engineer',
    department: 'Engineering',
    gender: 'male',
    country: 'IN',
    status: 'active',
    joinedOn: '2023-08-21',
    employmentType: 'full-time',
    salary: 1400000,
    profile: {
      status: 'draft',
      completion: 45,
      dateOfBirth: '1997-05-09',
      missingRecords: ['bank', 'nominee'],
      pendingDocuments: 0,
    },
  },
  // A recent joiner with no sign-in account yet, so "joined in the last 30 days" has someone.
  {
    id: 'emp-008',
    firstName: 'Meera',
    lastName: 'Iyer',
    email: 'meera@esperiaquantum.com',
    title: 'Design Intern',
    department: 'Design',
    gender: 'female',
    country: 'IN',
    status: 'active',
    joinedOn: isoDate(-9),
    employmentType: 'intern',
    salary: 360000,
    profile: {
      status: 'draft',
      completion: 20,
      dateOfBirth: isoDate(21, 22),
      missingRecords: ['aadhaar', 'bank', 'emergency-contact', 'nominee'],
      pendingDocuments: 1,
    },
  },
];

/**
 * New accounts fire the `onUserCreated` function, which writes the profile with no roles
 * (Employee only).
 * Wait for it to finish before setting our roles, so the trigger can't overwrite them.
 */
async function waitForOnUserCreated(uid: string, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await db.collection(COLLECTIONS.users).doc(uid).get()).exists) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  console.warn(chalk.yellow(`  ! onUserCreated did not run for ${uid} (functions emulator down?)`));
}

async function upsertUser(input: (typeof EMULATOR_TEST_USERS)[number]) {
  const roles = [...input.roles];
  let uid: string;
  try {
    uid = (await auth.getUserByEmail(input.email)).uid;
  } catch {
    uid = (
      await auth.createUser({
        email: input.email,
        password: EMULATOR_TEST_PASSWORD,
        displayName: input.displayName,
        emailVerified: true,
      })
    ).uid;
    await waitForOnUserCreated(uid);
  }

  // Link a Google identity so the account also works with the emulator's Google sign-in.
  try {
    await auth.updateUser(uid, {
      providerToLink: {
        providerId: 'google.com',
        uid: `google-${input.email}`,
        email: input.email,
        displayName: input.displayName,
      },
    });
  } catch {
    // Already linked.
  }

  await auth.setCustomUserClaims(uid, { roles });

  const now = new Date().toISOString();
  const profile: UserProfile = {
    uid,
    email: input.email,
    displayName: input.displayName,
    roles,
    createdAt: now,
    updatedAt: now,
    claimsUpdatedAt: now,
  };
  await db.collection(COLLECTIONS.users).doc(uid).set(profile, { merge: true });

  const labels = [EMPLOYEE_ROLE_LABEL, ...roles.map((r) => ROLE_LABELS[r])].join(' + ');
  console.log(`  ${chalk.green('✔')} ${input.email.padEnd(30)} ${chalk.cyan(labels)}`);
}

async function main() {
  console.log(chalk.bold(`\nSeeding emulators for ${chalk.cyan(EMULATOR_PROJECT_ID)}\n`));

  console.log(chalk.bold('Users'));
  for (const user of EMULATOR_TEST_USERS) await upsertUser(user);

  console.log(chalk.bold('\nEmployees'));
  const batch = db.batch();
  const now = new Date().toISOString();
  for (const { salary, profile, ...employee } of EMPLOYEES) {
    batch.set(db.collection(COLLECTIONS.employees).doc(employee.id), employee);
    const summary: EmployeeProfileSummary = { ...profile, employeeId: employee.id, updatedAt: now };
    batch.set(db.collection(COLLECTIONS.employeeProfiles).doc(employee.id), summary);
    const compensation: EmployeeCompensation = {
      employeeId: employee.id,
      salary,
      currency: COUNTRIES[employee.country].currency,
      updatedAt: now,
    };
    batch.set(db.collection(COLLECTIONS.compensation).doc(employee.id), compensation);
  }
  await batch.commit();
  console.log(
    `  ${chalk.green('✔')} ${EMPLOYEES.length} employees + compensation and profile records written`,
  );

  console.log(
    `\n${chalk.green.bold('Done.')} Sign in with ${chalk.yellow('Continue with Google')} on the` +
      ` login page and pick any user above.\n`,
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(chalk.red(`\n✖ Seeding failed: ${message}`));
  if (message.includes('ECONNREFUSED')) {
    console.error(chalk.yellow('  Are the emulators running? Start them with: npm run dev'));
  }
  process.exit(1);
});
