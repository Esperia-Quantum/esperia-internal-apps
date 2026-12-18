import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { connectStorageEmulator, getStorage } from 'firebase/storage';
import { EMULATOR_HOST, EMULATOR_PORTS, FUNCTIONS_REGION } from '@esperia/shared';

import { checkEnvironment, usingEmulators } from './environment';

export { usingEmulators };

const env = import.meta.env;

// Defence in depth: main.tsx already refuses to load the app in a blocked setup.
const problem = checkEnvironment();
if (problem) throw new Error(`${problem.title}: ${problem.detail}`);

export const firebaseApp = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);
export const functions = getFunctions(
  firebaseApp,
  env.VITE_FIREBASE_FUNCTIONS_REGION || FUNCTIONS_REGION,
);

if (usingEmulators) {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${EMULATOR_PORTS.auth}`, {
    disableWarnings: true,
  });
  connectFirestoreEmulator(db, EMULATOR_HOST, EMULATOR_PORTS.firestore);
  connectStorageEmulator(storage, EMULATOR_HOST, EMULATOR_PORTS.storage);
  connectFunctionsEmulator(functions, EMULATOR_HOST, EMULATOR_PORTS.functions);
  console.info(
    '%c[firebase] Using local emulators',
    'color:#a855f7;font-weight:bold',
    `UI: http://${EMULATOR_HOST}:${EMULATOR_PORTS.ui}`,
  );
}
