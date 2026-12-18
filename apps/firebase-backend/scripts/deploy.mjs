// npm run deploy                      (from the repo root)
// npm run deploy -- --only hosting    (extra args are passed to `firebase deploy`)
//
// The only supported way to deploy to production. There is deliberately no default
// project in .firebaserc, so a plain `firebase deploy` fails instead of hitting prod.
//
// Before anything is built or deployed this script checks that:
//   1. the working tree is clean, you are on `main`, and HEAD matches origin/main
//      (what gets deployed is exactly what is on GitHub);
//   2. you confirm by typing the project ID (in CI: pass --yes with CI=true);
// then it builds every workspace, checks the portal bundle uses the production
// config, and runs `firebase deploy --project prod`.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import chalk from 'chalk';

const backendDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.resolve(backendDir, '../..');
const PROD_ALIAS = 'prod';
const PROD_PROJECT = JSON.parse(readFileSync(path.join(backendDir, '.firebaserc'), 'utf8'))
  .projects[PROD_ALIAS];
const RELEASE_BRANCH = 'main';

const args = process.argv.slice(2);
const assumeYes = args.includes('--yes');
const firebaseArgs = args.filter((a) => a !== '--yes');

const tag = chalk.bgRed.white.bold(' deploy ');
const log = (msg = '') => console.log(`${tag} ${msg}`);
function fail(msg, hint) {
  log(chalk.red(`✖ ${msg}`));
  if (hint) log(chalk.dim(hint));
  process.exit(1);
}
function run(cmd, cmdArgs, opts = {}) {
  return spawnSync(cmd, cmdArgs, { cwd: repoRoot, encoding: 'utf8', ...opts });
}
const git = (...a) => run('git', a).stdout?.trim() ?? '';

log(chalk.bold(`Production deploy to ${chalk.cyan(PROD_PROJECT)}`));

// 1. Source checks: deploy exactly what is on origin/main.
const dirty = git('status', '--porcelain');
if (dirty) fail('Working tree has uncommitted changes.', 'Commit or stash them first:\n' + dirty);
const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
if (branch !== RELEASE_BRANCH) fail(`On branch "${branch}", not "${RELEASE_BRANCH}".`);
if (run('git', ['fetch', '--quiet', 'origin', RELEASE_BRANCH]).status !== 0) {
  fail(`Could not fetch origin/${RELEASE_BRANCH} to compare.`);
}
const head = git('rev-parse', 'HEAD');
if (head !== git('rev-parse', `origin/${RELEASE_BRANCH}`)) {
  fail(`HEAD is not the same as origin/${RELEASE_BRANCH}.`, 'Push or pull first.');
}
log(
  `${chalk.green('✔')} Clean ${RELEASE_BRANCH} at ${chalk.cyan(head.slice(0, 7))} ${git('log', '-1', '--format=%s')}`,
);

// 2. Explicit confirmation.
if (process.env.CI) {
  if (!assumeYes) fail('In CI, pass --yes to confirm the production deploy.');
} else {
  if (!process.stdin.isTTY) fail('Needs an interactive terminal to confirm.');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(
    `${tag} Type ${chalk.bold.red(PROD_PROJECT)} to deploy ${chalk.dim(firebaseArgs.join(' ') || '(everything)')}: `,
  );
  rl.close();
  if (answer.trim() !== PROD_PROJECT) fail('Confirmation did not match. Nothing was deployed.');
}

// 3. Build with production config, and check the portal bundle really uses it.
log('Building all workspaces…');
const require = createRequire(import.meta.url);
const turbo = path.join(path.dirname(require.resolve('turbo/package.json')), 'bin/turbo');
if (run(process.execPath, [turbo, 'run', 'build', '--force'], { stdio: 'inherit' }).status !== 0) {
  fail('Build failed. Nothing was deployed.');
}
const assetsDir = path.join(repoRoot, 'apps/esperia-hub/dist/assets');
const bundle = readdirSync(assetsDir)
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(path.join(assetsDir, f), 'utf8'))
  .join('\n');
if (!bundle.includes(PROD_PROJECT) || bundle.includes('demo-esperia')) {
  fail('Portal bundle does not contain the production Firebase config. Nothing was deployed.');
}
log(`${chalk.green('✔')} Portal bundle uses ${chalk.cyan(PROD_PROJECT)}`);

// 4. Deploy.
const firebaseBin = path.join(
  path.dirname(require.resolve('firebase-tools/package.json')),
  'lib/bin/firebase.js',
);
const result = run(
  process.execPath,
  [firebaseBin, 'deploy', '--project', PROD_ALIAS, ...firebaseArgs],
  {
    cwd: backendDir,
    stdio: 'inherit',
  },
);
process.exit(result.status ?? 1);
