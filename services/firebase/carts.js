import { deleteDoc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { clientTenantId, tdoc } from "@/services/firebase/tenant-path";

const cartRef = (uid) => tdoc("carts", uid);

export async function loadCart(uid) {
  const snap = await getDoc(cartRef(uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  return { items: Array.isArray(d.items) ? d.items : [], coupon: d.coupon ?? null };
}

export async function saveCart(uid, { items, coupon }) {
  if (items.length === 0 && !coupon) return deleteDoc(cartRef(uid));
  return setDoc(cartRef(uid), {
    items: items.slice(0, 50),
    coupon: coupon ?? null,
    tenantId: clientTenantId(),
    updatedAt: serverTimestamp(),
  });
}
