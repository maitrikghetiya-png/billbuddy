import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

/**
 * Firebase config for project "billbuddy-573dc" (Web app: BillBuddy).
 *
 * NOTE: For this hackathon demo, Firestore security rules are kept open:
 *   allow read, write: if true;
 * (Demo-only! A production app would add Firebase Auth and per-group rules.)
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDjqO-NRmPEkN4-oxPal7vJnNWGsr72Tak',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'billbuddy-573dc.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'billbuddy-573dc',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'billbuddy-573dc.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '756849712786',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:756849712786:web:4412e4ff5807cc2f05d04b',
};

export const isFirebaseConfigured =
  firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
  firebaseConfig.projectId !== 'YOUR_PROJECT_ID';

let db = null;
if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
}

export { db };
