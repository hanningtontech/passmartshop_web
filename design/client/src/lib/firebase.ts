import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  getIdTokenResult,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  type User,
} from "firebase/auth";
import {
  getFirestore,
  serverTimestamp,
  Timestamp,
  collection,
  doc,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { connectFirestoreEmulator } from "firebase/firestore";
import { connectAuthEmulator } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

// Private test copy (see scripts/localTest.md): only in `vite` development with VITE_LOCAL_TEST=1.
if (import.meta.env.DEV && import.meta.env.VITE_LOCAL_TEST === "1") {
  connectFirestoreEmulator(db, "127.0.0.1", 8085);
  connectAuthEmulator(auth, "http://127.0.0.1:9095", { disableWarnings: true });
}
export const now = serverTimestamp;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.projectId &&
    firebaseConfig.apiKey &&
    !String(firebaseConfig.projectId).includes("YOUR_")
);

export {
  Timestamp,
  serverTimestamp,
  collection,
  doc,
  query,
  where,
  orderBy,
  onAuthStateChanged,
  getIdTokenResult,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
};
export type { User };
