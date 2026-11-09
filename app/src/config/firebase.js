// Firebase-opsætning for appen.
// Alle værdier kommer fra .env (EXPO_PUBLIC_*), så intet projekt-specifikt er hardcodet.
// Når EXPO_PUBLIC_USE_EMULATORS=true, taler appen med Firebase Emulator Suite på
// udviklerens computer i stedet for det rigtige Firebase-projekt.
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  connectAuthEmulator,
} from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Samme region som Cloud Functions er deployet til (se functions/index.js).
export const FUNCTIONS_REGION = 'europe-west1';

const useEmulators = process.env.EXPO_PUBLIC_USE_EMULATORS === 'true';
// Telefonen i Expo Go skal bruge computerens IP på det lokale netværk, ikke "localhost".
const emulatorHost = process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost';

// Emulatorerne kører på demo-projektet "demo-kvit-appen" (se package.json → "emulators"),
// så appen skal bruge samme projekt-id, ellers rammer den forkerte data og Functions-adresser.
// Et "demo-" projekt kan aldrig ramme det rigtige Firebase-projekt ved en fejl.
const EMULATOR_PROJECT_ID = 'demo-kvit-appen';
const activeConfig = useEmulators
  ? {
      ...firebaseConfig,
      projectId: EMULATOR_PROJECT_ID,
      storageBucket: `${EMULATOR_PROJECT_ID}.appspot.com`,
    }
  : firebaseConfig;

// Ved hot reload køres filen igen; genbrug den eksisterende app i stedet for at fejle.
const alreadyInitialized = getApps().length > 0;
const app = alreadyInitialized ? getApp() : initializeApp(activeConfig);

// Login gemmes i AsyncStorage, så brugeren forbliver logget ind efter genstart.
export const auth = alreadyInitialized
  ? getAuth(app)
  : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });

export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app, FUNCTIONS_REGION);

if (useEmulators && !alreadyInitialized) {
  connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, emulatorHost, 8080);
  connectStorageEmulator(storage, emulatorHost, 9199);
  connectFunctionsEmulator(functions, emulatorHost, 5001);
}

export default app;
