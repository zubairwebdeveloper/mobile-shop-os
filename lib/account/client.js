import { apiUrl } from "@/services/firebase/tenant-path";
import { getFirebaseAuth } from "@/lib/firebase/client";

// Browser se /api/account/<action>. Token Authorization header mein jata hai.
export async function accountAction(action, body) {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Please sign in to continue.");
  const token = await user.getIdToken();
  let res;
  try {
    res = await fetch(apiUrl(`/api/account/${action}`), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Network problem. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message ?? "Something went wrong. Please try again.");
  return data.data;
}
