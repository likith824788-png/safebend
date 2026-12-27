import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getDatabase, Database } from 'firebase/database';

const DEFAULT_RTDB_URL = 'https://notice-board-177c9-default-rtdb.asia-southeast1.firebasedatabase.app';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || DEFAULT_RTDB_URL,
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let rtdb: Database | null = null;
let isFirebaseConfigured = false;

try {
  // Check if at least the minimal necessary keys are provided
  if (
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.apiKey.length > 5 &&
    !firebaseConfig.apiKey.includes('your_api_key')
  ) {
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }
    auth = getAuth(app);
    db = getFirestore(app);
    rtdb = getDatabase(app, firebaseConfig.databaseURL);
    isFirebaseConfigured = true;
    console.info('SafeBend: Firebase services connected successfully.');
  } else {
    console.info('SafeBend: Firebase credentials not configured. Running in high-fidelity DEMO MODE.');
  }
} catch (error) {
  console.warn('SafeBend: Unable to initialize Firebase. Falling back to DEMO MODE.', error);
  isFirebaseConfigured = false;
  app = null;
  auth = null;
  db = null;
  rtdb = null;
}

export { app, auth, db, rtdb, isFirebaseConfigured };
