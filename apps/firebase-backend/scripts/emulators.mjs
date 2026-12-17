// Starts the Firebase emulators with Cloud Functions rebuilt on change.
// Data is imported from / exported to ./emulator-data so it survives restarts.
//
// Run on its own:            npm run emulators
// Or with the portal:        npm run dev   (from the repo root)
// Debug functions:           add --inspect-functions (Node inspector on port 9229;
//                            attach with VS Code's "Functions: attach" config)
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import chalk from 'chalk';
import * as esbuild from 'esbuild';

import { buildOptions, writeDeployManifest } from './build.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dataDir = path.join(root, 'emulator-data');
const projectId = 'demo-esperia';

const tag = chalk.bgMagenta.white.bold(' emulators ');
const log = (msg) => console.log(`${tag} ${msg}`);

// Resolve the local firebase-tools CLI so we don't depend on PATH or a global install.
function firebaseBin() {
  const require = createRequire(path.join(root, 'package.json'));
  const pkgPath = require.resolve('firebase-tools/package.json');
  const { bin } = JSON.parse(readFileSync(pkgPath, 'utf8'));
  return path.join(path.dirname(pkgPath), typeof bin === 'string' ? bin : bin.firebase);
}

await writeDeployManifest();
const ctx = await esbuild.context({
  ...buildOptions,
  plugins: [
    {
      name: 'rebuild-log',
      setup(build) {
        build.onEnd((result) => {
          if (result.errors.length)
            log(chalk.red(`Functions build failed (${result.errors.length} errors)`));
          else log(chalk.green('Functions built'));
        });
      },
    },
  ],
});
await ctx.watch();

// Start only the emulators configured in firebase.json. Without --only, the CLI also
// starts hosting/extensions emulators for every product in the file.
const firebaseConfig = JSON.parse(readFileSync(path.join(root, 'firebase.json'), 'utf8'));
const only = Object.entries(firebaseConfig.emulators ?? {})
  .filter(([name, v]) => v && typeof v === 'object' && !['hub', 'ui', 'logging'].includes(name))
  .map(([name]) => name)
  .join(',');

const args = [
  'emulators:start',
  '--project',
  projectId,
  '--only',
  only,
  '--export-on-exit',
  dataDir,
];
if (existsSync(dataDir)) args.push('--import', dataDir);
const inspectFunctions =
  process.argv.includes('--inspect-functions') || !!process.env.INSPECT_FUNCTIONS;
if (inspectFunctions) args.push('--inspect-functions', '9229');

log(
  `Project ${chalk.cyan(projectId)} ${chalk.dim('(demo project: no real Firebase resources are touched)')}`,
);
if (inspectFunctions) {
  log(
    `Functions debugger on ${chalk.cyan('127.0.0.1:9229')} ${chalk.dim('(timeouts disabled while inspecting)')}`,
  );
}
log(`Persisting data in ${chalk.cyan(path.relative(process.cwd(), dataDir) || dataDir)}`);

// Detached = own process group, so a terminal Ctrl+C reaches only this script,
// which forwards exactly one SIGINT. A second SIGINT would make the Firebase CLI
// skip --export-on-exit.
const child = spawn(process.execPath, [firebaseBin(), ...args], {
  cwd: root,
  stdio: 'inherit',
  detached: true,
});

// One Ctrl+C can arrive as several signals: the terminal signals every process in
// the foreground group, and each `npm run` layer forwards it again. Treat repeats
// within this window as the same keypress; a later one means "force quit".
const DUPLICATE_SIGNAL_WINDOW_MS = 1500;
let stopRequestedAt = 0;
let forced = false;

const isFirebaseRunning = () => child.exitCode === null && child.signalCode === null;

/** PIDs of every descendant of `rootPid` (children, grandchildren, …). */
function descendantPids(rootPid) {
  const childrenOf = new Map();
  const ps = spawnSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' });
  for (const line of (ps.stdout ?? '').split('\n')) {
    const [pid, ppid] = line.trim().split(/\s+/).map(Number);
    if (!pid) continue;
    if (!childrenOf.has(ppid)) childrenOf.set(ppid, []);
    childrenOf.get(ppid).push(pid);
  }
  const result = [];
  const queue = [rootPid];
  while (queue.length) {
    for (const pid of childrenOf.get(queue.shift()) ?? []) {
      result.push(pid);
      queue.push(pid);
    }
  }
  return result;
}

/**
 * Kill the Firebase CLI and every process it spawned. Firebase starts its Java
 * emulators (Firestore, Storage rules) in their own process groups, so killing the
 * group is not enough: walk the process tree and kill each PID.
 */
function forceKillFirebase() {
  if (forced) return;
  forced = true;
  log(chalk.red('Forcing shutdown (emulator data will not be exported)'));
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    return;
  }
  // Collect the tree before killing anything: once a parent dies, its children are
  // re-parented and can no longer be found from it.
  const pids = [...descendantPids(child.pid).reverse(), child.pid];
  for (const pid of pids) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }
}

const stop = (signal) => {
  if (stopRequestedAt) {
    if (Date.now() - stopRequestedAt >= DUPLICATE_SIGNAL_WINDOW_MS) forceKillFirebase();
    return;
  }
  stopRequestedAt = Date.now();
  log(chalk.yellow(`Received ${signal}: exporting data and stopping emulators…`));
  log(chalk.dim('Press Ctrl+C again to force quit'));
  child.kill('SIGINT');
};
process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
// Used by the root launcher (dev) to force quit without the duplicate window.
process.on('SIGUSR2', forceKillFirebase);
process.on('exit', () => {
  // Unexpected exit: ask Firebase to shut down cleanly. It runs in its own process
  // group, so it finishes exporting and exits on its own instead of being orphaned.
  if (!forced && isFirebaseRunning()) child.kill('SIGINT');
});

child.on('exit', async (code, signal) => {
  await ctx.dispose();
  log(
    stopRequestedAt
      ? chalk.green(forced ? 'Emulators killed' : 'Emulators stopped')
      : chalk.red(`Emulators exited (${signal ?? code})`),
  );
  process.exit(code ?? (stopRequestedAt && !forced ? 0 : 1));
});
