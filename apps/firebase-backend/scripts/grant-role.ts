// Grant roles to a user directly with the Admin SDK. Use it to bootstrap the first
// org admin in a new project (nobody can call `setUserRoles` until one exists).
//
//   npm run grant-role -- --email you@esperiaquantum.com --role org-admin --project <project-id>
//   npm run grant-role -- --email you@esperiaquantum.com --role org-admin --emulator
//
// Production needs Application Default Credentials: gcloud auth application-default login
// The user must have signed in to the portal once, so their account exists.
import { parseArgs } from 'node:util';
import chalk from 'chalk';
import {
  COLLECTIONS,
  EMULATOR_HOST,
  EMULATOR_PORTS,
  EMULATOR_PROJECT_ID,
  ROLES,
  isCompanyEmail,
  isRole,
  normalizeRoles,
  type AuditLogEntry,
} from '@esperia/shared';

const fail = (msg: string): never => {
  console.error(chalk.red(`✖ ${msg}`));
  process.exit(1);
};

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    role: { type: 'string', multiple: true },
    project: { type: 'string' },
    emulator: { type: 'boolean', default: false },
  },
});

const email = values.email ?? fail('Missing --email');
const requested = (values.role ?? []).flatMap((r) => r.split(','));
if (!requested.length) fail(`Missing --role (one of: ${ROLES.join(', ')})`);
const invalid = requested.filter((r) => !isRole(r));
if (invalid.length) fail(`Unknown role(s): ${invalid.join(', ')}. Valid: ${ROLES.join(', ')}`);
if (!isCompanyEmail(email)) fail(`${email} is not a company account.`);

let projectId: string;
if (values.emulator) {
  process.env.FIRESTORE_EMULATOR_HOST = `${EMULATOR_HOST}:${EMULATOR_PORTS.firestore}`;
  process.env.FIREBASE_AUTH_EMULATOR_HOST = `${EMULATOR_HOST}:${EMULATOR_PORTS.auth}`;
  projectId = EMULATOR_PROJECT_ID;
} else {
  projectId = values.project ?? fail('Missing --project (or pass --emulator)');
}

const { initializeApp } = await import('firebase-admin/app');
const { getAuth } = await import('firebase-admin/auth');
const { getFirestore } = await import('firebase-admin/firestore');
const app = initializeApp({ projectId });
const auth = getAuth(app);
const db = getFirestore(app);

const target = `${chalk.cyan(projectId)}${values.emulator ? chalk.dim(' (emulator)') : chalk.yellow(' (PRODUCTION)')}`;
console.log(chalk.bold(`\nGranting roles on ${target}`));

const user = await auth
  .getUserByEmail(email)
  .catch(() => fail(`No account for ${email}. They must sign in to the portal once first.`));
const before = normalizeRoles(user.customClaims?.['roles']);
const after = normalizeRoles([...before, ...requested]);

const { role: _legacyRole, ...otherClaims } = user.customClaims ?? {};
await auth.setCustomUserClaims(user.uid, { ...otherClaims, roles: after });

const now = new Date().toISOString();
await db
  .collection(COLLECTIONS.users)
  .doc(user.uid)
  .set({ roles: after, updatedAt: now, claimsUpdatedAt: now }, { merge: true });

const entry: AuditLogEntry = {
  action: 'roles.updated',
  actorUid: 'cli',
  actorEmail: 'grant-role script',
  targetUid: user.uid,
  targetEmail: email,
  before,
  after,
  at: now,
};
await db.collection(COLLECTIONS.auditLogs).add(entry);

console.log(`  ${chalk.green('✔')} ${email}`);
console.log(`    before: ${before.length ? before.join(', ') : chalk.dim('none')}`);
console.log(`    after:  ${chalk.green(after.join(', '))}\n`);
process.exit(0);
