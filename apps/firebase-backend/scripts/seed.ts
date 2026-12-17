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

/**
 * Directory + compensation data for each test user (matched by email).
 * Kept here, not in @esperia/shared, so salaries never end up in the portal bundle.
 */
const EMPLOYEES: (Employee & { salary: number })[] = [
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
    salary: 250000,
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
    salary: 230000,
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
    salary: 4200000,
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
    salary: 1800000,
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
    salary: 1200000,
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
    salary: 1600000,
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
    salary: 1400000,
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
  for (const { salary, ...employee } of EMPLOYEES) {
    batch.set(db.collection(COLLECTIONS.employees).doc(employee.id), employee);
    const compensation: EmployeeCompensation = {
      employeeId: employee.id,
      salary,
      currency: COUNTRIES[employee.country].currency,
      updatedAt: now,
    };
    batch.set(db.collection(COLLECTIONS.compensation).doc(employee.id), compensation);
  }
  await batch.commit();
  console.log(`  ${chalk.green('✔')} ${EMPLOYEES.length} employees + compensation records written`);

  console.log(
    `\n${chalk.green.bold('Done.')} Use the quick sign-in buttons on the login page, or sign in with` +
      ` any user above and password ${chalk.yellow(EMULATOR_TEST_PASSWORD)}\n`,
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
