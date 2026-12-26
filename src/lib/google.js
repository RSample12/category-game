import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  deleteUser,
  indexedDBLocalPersistence,
  initializeAuth,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

/**
 * Signing in with Google, through Firebase Authentication. Only lib/account.js uses this, and only loads
 * it once somebody wants to sign in or already has. All of this is meant to be public.
 */
const app = initializeApp({
  apiKey: 'AIzaSyCArVmLJVVNhAkaDKOZnv9ntr__VnntBUs',
  authDomain: 'playguesswork.app', // what Google's window says. vercel.json passes /__/auth on to Firebase; Google's client lists the address
  projectId: 'playguesswork',
  appId: '1:485891868723:web:59091fdd7cb9ac15f1fb46',
});
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  popupRedirectResolver: browserPopupRedirectResolver,
});
const google = () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' }); // phones get shared
  return provider;
};

export const ready = () => auth.authStateReady();
/** Proof of who this is, for our server. Null when signed out. */
export const token = async () => (await auth.currentUser?.getIdToken()) ?? null;
export const signIn = () => signInWithPopup(auth, google());
export const leave = () => signOut(auth);
/** Google wants to be sure it's them before an account goes. */
export const confirm = () => reauthenticateWithPopup(auth.currentUser, google());
export const erase = () => deleteUser(auth.currentUser);
