import { apiUrl } from "@/services/firebase/tenant-path";
// Browser se AI routes call karne ka helper. Server ke error messages user-friendly hain.
export async function postAi(path, body, { token } = {}) {
  let res;
  try {
    res = await fetch(apiUrl(`/api/ai/${path}`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Network problem. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message ?? "The AI assistant could not answer right now.");
  return data;
}
