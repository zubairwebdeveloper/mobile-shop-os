import { collection, doc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import { DEFAULT_TENANT_ID } from "@/lib/tenant/config";

// Client ka tenant: TenantProvider (server-resolved) render par set karta hai, isliye koi bhi hook/effect chalne se
// pehle ye sahi hota hai. Har client Firestore path `tenants/{id}/...` ke andar hai (rules path se isolation dete hain).
let current = DEFAULT_TENANT_ID;
export const setClientTenantId = (id) => {
  if (typeof id === "string" && id) current = id;
};
export const clientTenantId = () => current;

// Path-based mode mein API/links ka prefix ("/shop/<slug>"), warna "". Cookie par bharosa nahi karte (do tabs mein do shops).
let base = "";
export const setClientBase = (b) => {
  base = typeof b === "string" ? b : "";
};
export const apiUrl = (path) => `${base}${path}`;

export const tcol = (name) => collection(getFirebaseDb(), "tenants", current, name);
export const tdoc = (name, id) => doc(getFirebaseDb(), "tenants", current, name, id);
