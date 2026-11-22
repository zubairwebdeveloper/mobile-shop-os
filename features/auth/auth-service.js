import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { ensureUserProfile } from "@/services/firebase/users";

export async function registerWithEmail({ name, email, password }) {
  const auth = getFirebaseAuth();
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  await ensureUserProfile(user, { displayName: name });
  // Verification mail best-effort: fail ho to registration fail nahi hoti.
  await sendEmailVerification(user).catch(() => {});
  return user;
}

export async function loginWithEmail({ email, password }) {
  const { user } = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  return user;
}

export async function loginWithGoogle() {
  const { user } = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
  await ensureUserProfile(user);
  return user;
}

export const sendResetEmail = (email) => sendPasswordResetEmail(getFirebaseAuth(), email);

export async function resendVerification() {
  const user = getFirebaseAuth().currentUser;
  if (user && !user.emailVerified) await sendEmailVerification(user);
}

export const signOutUser = () => fbSignOut(getFirebaseAuth());
