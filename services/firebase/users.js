import { getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { clientTenantId, tdoc } from "@/services/firebase/tenant-path";

const userRef = (uid) => tdoc("users", uid);

// Profile document nahi hai to banata hai (rules ke allowed keys hi bhejta hai).
export async function ensureUserProfile(user, overrides = {}) {
  const ref = userRef(user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();
  const data = {
    displayName: overrides.displayName ?? user.displayName ?? "",
    email: user.email,
    phone: "",
    photoURL: user.photoURL ?? null,
    tenantId: clientTenantId(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, data);
  return data;
}

export async function getUserProfile(uid) {
  const snap = await getDoc(userRef(uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateUserProfile(uid, { displayName, phone, photoURL, prefs }) {
  const patch = { updatedAt: serverTimestamp() };
  if (displayName !== undefined) patch.displayName = displayName;
  if (phone !== undefined) patch.phone = phone;
  if (photoURL !== undefined) patch.photoURL = photoURL;
  if (prefs !== undefined) patch.prefs = prefs;
  await updateDoc(userRef(uid), patch);
}
