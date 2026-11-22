import { getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { tcol } from "@/services/firebase/tenant-path";
import { orderToView } from "@/lib/orders/order-view";

// Rules ke mutabiq sirf apne orders (userId == uid). Index: userId ASC + createdAt DESC.
export async function listMyOrders(uid, max = 20) {
  const q = query(
    tcol("orders"),
    where("userId", "==", uid),
    orderBy("createdAt", "desc"),
    limit(max),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => orderToView(d.id, d.data()));
}
