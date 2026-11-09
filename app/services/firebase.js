// services/firebase.js
// Forbindelsen til Firebase. Alle værdier kommer fra .env (EXPO_PUBLIC_*),
// så intet projekt-specifikt er hardcodet i koden.
//
// Appen kører direkte mod projektet kvit-appen (Firestore og Storage i
// europe-west1). Sættes EXPO_PUBLIC_USE_EMULATORS=true, taler den i stedet
// med Firebase Emulator Suite på udviklerens computer.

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
const REGION = 'europe-west1';

const brugEmulatorer = process.env.EXPO_PUBLIC_USE_EMULATORS === 'true';
// Telefonen i Expo Go skal bruge computerens IP på det lokale netværk, ikke "localhost".
const emulatorVaert = process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost';

// Emulatorerne kører på demo-projektet "demo-kvit-appen" (se package.json → "emulators").
// Et "demo-" projekt kan aldrig ramme det rigtige Firebase-projekt ved en fejl.
const EMULATOR_PROJEKT = 'demo-kvit-appen';
const aktivConfig = brugEmulatorer
  ? {
      ...firebaseConfig,
      projectId: EMULATOR_PROJEKT,
      storageBucket: `${EMULATOR_PROJEKT}.appspot.com`,
    }
  : firebaseConfig;

// Ved hot reload køres filen igen - genbrug den eksisterende app i stedet for at fejle.
const alleredeStartet = getApps().length > 0;
const app = alleredeStartet ? getApp() : initializeApp(aktivConfig);

// Login gemmes i AsyncStorage, så brugeren forbliver logget ind efter genstart.
export const auth = alleredeStartet
  ? getAuth(app)
  : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });

export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app, REGION);

if (brugEmulatorer && !alleredeStartet) {
  connectAuthEmulator(auth, `http://${emulatorVaert}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, emulatorVaert, 8080);
  connectStorageEmulator(storage, emulatorVaert, 9199);
  connectFunctionsEmulator(functions, emulatorVaert, 5001);
}

export default app;
