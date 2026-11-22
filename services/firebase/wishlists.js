import { deleteDoc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { clientTenantId, tdoc } from "@/services/firebase/tenant-path";

const ref = (uid) => tdoc("wishlists", uid);

export async function loadWishlist(uid) {
  const snap = await getDoc(ref(uid));
  const ids = snap.exists() ? snap.data().ids : [];
  return Array.isArray(ids) ? ids.filter((x) => typeof x === "string") : [];
}

export async function saveWishlist(uid, ids) {
  if (ids.length === 0) return deleteDoc(ref(uid));
  return setDoc(ref(uid), { ids: ids.slice(0, 200), tenantId: clientTenantId(), updatedAt: serverTimestamp() });
}
