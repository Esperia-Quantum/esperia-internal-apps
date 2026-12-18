/**
 * Which Firebase project this build talks to, and whether that is allowed here.
 * Deliberately has no Firebase imports: main.tsx checks this *before* Firebase loads,
 * so a blocked configuration never opens a connection.
 */
const env = import.meta.env;

export const firebaseProjectId: string = env.VITE_FIREBASE_PROJECT_ID ?? '';
export const usingEmulators = env.VITE_USE_FIREBASE_EMULATORS === 'true';
/** "demo-" projects are emulator-only and can never reach real Firebase resources. */
export const isDemoProject = firebaseProjectId.startsWith('demo-');

const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1', '[::1]', '::1'];
/** Vite dev server, or any build served from this machine (e.g. `vite preview`). */
export const isLocalMachine = env.DEV || LOCAL_HOSTNAMES.includes(window.location.hostname);

/** Explicit opt-in to use real (production) data from a local machine. */
export const prodAllowedLocally = env.VITE_ALLOW_PROD === 'true';

/** Local session connected to real data: show a permanent warning banner. */
export const isLocalProductionSession = isLocalMachine && !usingEmulators;

export interface EnvironmentProblem {
  title: string;
  detail: string;
  fix: string;
}

export function checkEnvironment(): EnvironmentProblem | null {
  if (!firebaseProjectId) {
    return {
      title: 'Firebase project not configured',
      detail: 'VITE_FIREBASE_PROJECT_ID is empty.',
      fix: 'Check apps/esperia-hub/.env and .env.production.',
    };
  }
  if (usingEmulators && !isDemoProject) {
    return {
      title: 'Emulator mode with a real project',
      detail: `Emulator mode must use a "demo-" project ID, but this build uses "${firebaseProjectId}".`,
      fix: 'Use the demo config in apps/esperia-hub/.env.',
    };
  }
  if (!usingEmulators && isDemoProject) {
    return {
      title: 'Demo project without emulators',
      detail: `"${firebaseProjectId}" only exists in the local emulators.`,
      fix: 'Set VITE_USE_FIREBASE_EMULATORS=true, or use the production config.',
    };
  }
  if (isLocalProductionSession && !prodAllowedLocally) {
    return {
      title: 'Blocked: local connection to production',
      detail: `This local dev server is configured for the real Firebase project "${firebaseProjectId}". To protect production data, that is blocked by default.`,
      fix: 'For local development use: npm run dev. If you really need production data: VITE_ALLOW_PROD=true npm run dev:prod',
    };
  }
  return null;
}
