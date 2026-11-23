import { apiUrl } from "@/services/firebase/tenant-path";
import { getFirebaseAuth } from "@/lib/firebase/client";

export class PlaceOrderError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// Order sirf server API ke zariye banta hai. ID token Authorization header mein jata hai.
export async function placeOrder(payload) {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new PlaceOrderError("UNAUTHENTICATED", "Please sign in to place your order.");
  const token = await user.getIdToken();

  let res;
  try {
    res = await fetch(apiUrl("/api/orders"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new PlaceOrderError("NETWORK", "Network problem. Check your connection and try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new PlaceOrderError(data?.error?.code ?? "UNKNOWN", data?.error?.message ?? "We could not place your order.");
  }
  return data.order;
}

export function newClientRequestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
