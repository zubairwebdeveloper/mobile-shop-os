import "server-only";
import { getAdminDb } from "@/lib/firebase/admin";
import { currentTenantId } from "@/lib/tenant/context";

// Tenant-scoped Firestore facade. Har business collection `tenants/{id}/<name>` ke andar hoti hai,
// isliye doosre tenant ka data ek hi path se bhi nahi mil sakta. `id` aur `raw` bhi milte hain.
export function scopedDb(tenantId) {
  if (!tenantId || typeof tenantId !== "string")
    throw new Error("scopedDb: tenantId required");
  // Lazy: Firebase configured na ho to bhi `await tdb()` (default tenant) crash nahi karta; guards pehle chalte hain.
  const root = () => getAdminDb();
  const base = () => root().collection("tenants").doc(tenantId);
  return {
    id: tenantId,
    get raw() {
      return root();
    },
    get base() {
      return base();
    },
    collection: (name) => base().collection(name),
    getAll: (...refs) =>
      refs.length ? root().getAll(...refs) : Promise.resolve([]),
    runTransaction: (fn, opts) => root().runTransaction(fn, opts),
    batch: () => root().batch(),
  };
}

// Maujooda request ke tenant ka db.
export async function tdb() {
  return scopedDb(await currentTenantId());
}
