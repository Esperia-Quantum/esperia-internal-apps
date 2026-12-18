// npm run dev
//
// 1. Starts the Firebase emulators (apps/firebase-backend).
// 2. Waits until every emulator configured in firebase.json is accepting connections.
// 3. Starts the Esperia Hub against the emulators (apps/esperia-hub, default .env).
// 4. Prints the Esperia Hub and Emulator UI URLs and opens both in the default browser.
//    Skip opening with: npm run dev -- --no-open   (or NO_OPEN=1)
//    Debug functions:   npm run dev -- --inspect-functions
//
// Ctrl+C stops the portal first, then the emulators (which export their data).
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import chalk from 'chalk';

const isWindows = process.platform === 'win32';
const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const backendDir = path.join(repoRoot, 'apps/firebase-backend');
const portalDir = path.join(repoRoot, 'apps/esperia-hub');

const READY_TIMEOUT_MS = Number(process.env.EMULATOR_READY_TIMEOUT_MS ?? 5 * 60_000);
const POLL_INTERVAL_MS = 500;

const tags = {
  launcher: chalk.bgBlue.white.bold(' launcher  '),
  emu: chalk.bgMagenta.white.bold(' emulators '),
  web: chalk.bgCyan.black.bold('esperia-hub'),
};
const log = (msg) => console.log(`${tags.launcher} ${msg}`);

// ---------- config ----------

/** Emulators to wait for, read from firebase.json (single source of truth). */
function readEmulatorTargets() {
  const config = JSON.parse(readFileSync(path.join(backendDir, 'firebase.json'), 'utf8'));
  return Object.entries(config.emulators ?? {})
    .filter(([, v]) => v && typeof v === 'object' && typeof v.port === 'number')
    .filter(([, v]) => v.enabled !== false)
    .map(([name, v]) => ({ name, host: v.host ?? '127.0.0.1', port: v.port }));
}

function viteBin() {
  const require = createRequire(path.join(portalDir, 'package.json'));
  const pkgPath = require.resolve('vite/package.json');
  const { bin } = JSON.parse(readFileSync(pkgPath, 'utf8'));
  return path.join(path.dirname(pkgPath), typeof bin === 'string' ? bin : bin.vite);
}

// ---------- process helpers ----------

let lastOutputAt = Date.now();

/** Pipe a child's output line by line with a coloured prefix. */
function prefixOutput(child, tag) {
  child.lines = new EventTarget();
  for (const stream of [child.stdout, child.stderr]) {
    readline.createInterface({ input: stream }).on('line', (line) => {
      lastOutputAt = Date.now();
      console.log(`${tag} ${line}`);
      child.lines.dispatchEvent(new CustomEvent('line', { detail: line }));
    });
  }
}

const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');

/** Resolves with the URL Vite prints ("Local: http://localhost:5173/"). */
function waitForViteUrl(child, timeoutMs = 60_000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Timed out waiting for Vite to start')),
      timeoutMs,
    );
    child.lines.addEventListener('line', (event) => {
      const match = stripAnsi(event.detail).match(/Local:\s+(https?:\/\/\S+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1].replace(/\/$/, ''));
      }
    });
    child.exited.then(() => reject(new Error('esperia-hub exited before it was ready')));
  });
}

/** Wait until no child has printed anything for `quietMs` (capped at `maxMs`). */
async function waitForQuiet(quietMs = 1000, maxMs = 8000) {
  const started = Date.now();
  while (Date.now() - lastOutputAt < quietMs && Date.now() - started < maxMs) {
    await new Promise((r) => setTimeout(r, 100));
  }
}

const shouldOpenBrowser =
  !process.argv.includes('--no-open') && !process.env.NO_OPEN && !process.env.CI;

/** Open a URL in the system's default browser. */
function openInBrowser(url) {
  const [cmd, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '""', url]]
        : ['xdg-open', [url]];
  const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
  child.on('error', () => log(chalk.yellow(`Could not open a browser. Visit ${url}`)));
  child.unref();
}

function start(name, args, cwd, tag, extraEnv = {}, { ipc = false } = {}) {
  const child = spawn(process.execPath, args, {
    cwd,
    // Own process group: Ctrl+C reaches only this script, which then stops
    // children in order (portal first, then emulators) with a single signal each.
    detached: true,
    // IPC: on Windows the emulator runner is stopped with messages, not signals.
    stdio: ipc ? ['ignore', 'pipe', 'pipe', 'ipc'] : ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? '1', ...extraEnv },
  });
  prefixOutput(child, tag);
  child.exited = new Promise((resolve) =>
    child.on('exit', (code, signal) => resolve({ name, code, signal })),
  );
  return child;
}

const isRunning = (child) => child && child.exitCode === null && child.signalCode === null;

// ---------- readiness ----------

function canConnect({ host, port }) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(1000, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });
}

/** Names of emulators the Firebase emulator hub reports as running. */
async function hubEmulators(hub) {
  try {
    const res = await fetch(`http://${hub.host}:${hub.port}/emulators`, {
      signal: AbortSignal.timeout(1000),
    });
    return res.ok ? Object.keys(await res.json()) : [];
  } catch {
    return [];
  }
}

async function waitForEmulators(targets, emulatorsProcess) {
  const hub = targets.find((t) => t.name === 'hub');
  const pending = new Set(targets.map((t) => t.name));
  const started = Date.now();
  let lastReport = 0;

  log(`Waiting for emulators: ${chalk.cyan(targets.map((t) => t.name).join(', '))}`);

  while (pending.size > 0) {
    if (!isRunning(emulatorsProcess)) {
      throw new Error('Firebase emulators exited before they were ready (see output above).');
    }
    if (Date.now() - started > READY_TIMEOUT_MS) {
      throw new Error(
        `Timed out after ${READY_TIMEOUT_MS / 1000}s waiting for: ${[...pending].join(', ')}`,
      );
    }

    const registered = hub ? await hubEmulators(hub) : [];
    for (const target of targets) {
      if (!pending.has(target.name)) continue;
      // An emulator counts as ready when its port accepts connections and,
      // if the hub is up, the hub has registered it.
      const hubOk = !hub || target.name === 'hub' || registered.includes(target.name);
      if (hubOk && (await canConnect(target))) {
        pending.delete(target.name);
        log(
          `${chalk.green('✔')} ${target.name.padEnd(10)} ${chalk.dim(`${target.host}:${target.port}`)}`,
        );
      }
    }

    if (pending.size > 0) {
      if (Date.now() - lastReport > 15_000 && Date.now() - started > 5_000) {
        lastReport = Date.now();
        log(
          chalk.dim(
            `Still waiting for ${[...pending].join(', ')}… (first run downloads emulator binaries)`,
          ),
        );
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
  }

  // Ports are open; now wait for the Firebase CLI's own "All emulators ready!" signal
  // (printed once functions are loaded). Fall back after 60s in case its wording changes.
  const signalDeadline = Date.now() + 60_000;
  while (!emulatorsProcess.reportedReady && Date.now() < signalDeadline) {
    if (!isRunning(emulatorsProcess)) {
      throw new Error('Firebase emulators exited before they were ready (see output above).');
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!emulatorsProcess.reportedReady) {
    log(chalk.yellow('Firebase did not print "All emulators ready", continuing anyway'));
  }

  return Math.round((Date.now() - started) / 1000);
}

// ---------- main ----------

const targets = readEmulatorTargets();
let emulators;
let portal;
let shuttingDown = false;
let shutdownStartedAt = 0;
let forcing = false;

// With `npm run`, one Ctrl+C reaches this script twice within milliseconds: once from
// the terminal and once forwarded by npm. Repeats inside this window are the same
// keypress; a later one is a real second Ctrl+C and means "force quit".
const DUPLICATE_SIGNAL_WINDOW_MS = 1500;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Signal a detached child's whole process group (the child plus anything it spawned). */
function killGroup(child, signal) {
  if (isWindows) {
    // No process groups or signals on Windows: kill the process tree.
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    return;
  }
  try {
    process.kill(-child.pid, signal);
  } catch {
    child.kill(signal);
  }
}

/**
 * Ask the emulator runner to stop. On Windows, kill('SIGINT') would terminate it at
 * once (no export, Firebase orphaned), so it gets a message over IPC instead.
 */
function signalEmulators(kind) {
  if (isWindows) {
    if (emulators.connected) emulators.send(kind);
    return;
  }
  emulators.kill(kind === 'force' ? 'SIGUSR2' : 'SIGINT');
}

async function forceExit() {
  forcing = true;
  log(chalk.red('Forcing exit (emulator data will not be exported)'));
  if (isRunning(portal)) killGroup(portal, 'SIGKILL');
  if (isRunning(emulators)) {
    // SIGUSR2 tells the emulator runner to kill the Firebase process tree itself;
    // killing only the runner would leave Firebase orphaned and its ports in use.
    signalEmulators('force');
    await Promise.race([emulators.exited, sleep(5000)]);
    if (isRunning(emulators)) killGroup(emulators, 'SIGKILL');
  }
  log(chalk.red('Stopped (forced)'));
  process.exit(1);
}

async function shutdown(reason, exitCode = 0) {
  if (shuttingDown) {
    const isDuplicate = Date.now() - shutdownStartedAt < DUPLICATE_SIGNAL_WINDOW_MS;
    if (!forcing && !isDuplicate && reason.startsWith('Ctrl+C')) await forceExit();
    return;
  }
  shuttingDown = true;
  shutdownStartedAt = Date.now();
  log(chalk.yellow(`${reason}: shutting down…`));

  if (isRunning(portal)) {
    portal.kill('SIGTERM');
    await Promise.race([portal.exited, sleep(5000)]);
    if (isRunning(portal)) killGroup(portal, 'SIGKILL');
  }
  if (isRunning(emulators)) {
    log(chalk.dim('Stopping emulators and exporting data (this can take a few seconds)…'));
    log(chalk.dim('Press Ctrl+C again to force quit'));
    signalEmulators('stop');
    await emulators.exited;
  }
  if (forcing) return; // forceExit() finishes up and exits with code 1
  log('Bye 👋');
  process.exit(exitCode);
}

process.on('SIGINT', () => void shutdown('Ctrl+C received'));
process.on('SIGTERM', () => void shutdown('SIGTERM received'));
process.on('exit', () => {
  // Safety net if this script dies unexpectedly.
  if (isRunning(portal)) killGroup(portal, 'SIGKILL');
  // Ask the emulators to stop cleanly; they export data and exit on their own.
  // (On Windows the runner sees the IPC channel close and does the same.)
  if (!forcing && isRunning(emulators) && !isWindows) emulators.kill('SIGINT');
});

console.log(chalk.bold(`\n${chalk.magenta('◆')} Esperia dev (emulator mode)\n`));

// Fail fast if something is already using an emulator port.
const busy = [];
for (const t of targets) if (await canConnect(t)) busy.push(t);
if (busy.length) {
  log(chalk.red(`Ports already in use: ${busy.map((t) => `${t.name}:${t.port}`).join(', ')}`));
  log(chalk.yellow('Another emulator instance may be running. Stop it and try again.'));
  process.exit(1);
}

// Step 1: emulators
log(`Step 1/3 ${chalk.bold('Starting Firebase emulators')}`);
const emulatorArgs = process.argv.includes('--inspect-functions') ? ['--inspect-functions'] : [];
emulators = start(
  'emulators',
  [path.join(backendDir, 'scripts/emulators.mjs'), ...emulatorArgs],
  backendDir,
  tags.emu,
  {},
  { ipc: isWindows },
);
emulators.reportedReady = false;
emulators.lines.addEventListener('line', (event) => {
  if (/All emulators ready/i.test(stripAnsi(event.detail))) emulators.reportedReady = true;
});
emulators.exited.then(({ code, signal }) => {
  if (!shuttingDown) void shutdown(`Emulators exited unexpectedly (${signal ?? code})`, 1);
});

// Step 2: wait
log(`Step 2/3 ${chalk.bold('Waiting for all emulators to be ready')}`);
try {
  const secs = await waitForEmulators(targets, emulators);
  log(chalk.green(`All ${targets.length} emulators ready in ${secs}s`));
} catch (error) {
  log(chalk.red(error.message));
  await shutdown('Startup failed', 1);
}

// Step 3: portal
log(`Step 3/3 ${chalk.bold('Starting esperia-hub (vite, emulator config)')}`);
// Force emulator config even if someone's .env.local points elsewhere.
portal = start('esperia-hub', [viteBin()], portalDir, tags.web, {
  VITE_USE_FIREBASE_EMULATORS: 'true',
});
portal.exited.then(({ code, signal }) => {
  if (!shuttingDown) void shutdown(`esperia-hub exited (${signal ?? code})`, code ?? 1);
});

let portalUrl;
try {
  portalUrl = await waitForViteUrl(portal);
} catch (error) {
  log(chalk.red(error.message));
  await shutdown('Startup failed', 1);
}

// Let the emulators and Vite finish their startup logs so the summary is printed last.
await waitForQuiet();

const ui = targets.find((t) => t.name === 'ui');
const uiUrl = ui ? `http://${ui.host}:${ui.port}` : null;
const line = chalk.dim('─'.repeat(56));

console.log(
  [
    '',
    line,
    `  ${chalk.green.bold('✔ Esperia dev environment is ready')}`,
    '',
    `  ${chalk.bold('Esperia Hub')}   ${chalk.cyan.underline(portalUrl)}`,
    uiUrl ? `  ${chalk.bold('Emulator UI')}   ${chalk.magenta.underline(uiUrl)}` : null,
    '',
    `  ${chalk.dim('First time? Seed test users in another terminal: npm run seed')}`,
    `  ${chalk.dim('Press Ctrl+C to stop everything')}`,
    line,
    '',
  ]
    .filter((l) => l !== null)
    .join('\n'),
);

if (shouldOpenBrowser) {
  if (uiUrl) openInBrowser(uiUrl);
  openInBrowser(portalUrl); // opened last so it ends up as the active tab
}
