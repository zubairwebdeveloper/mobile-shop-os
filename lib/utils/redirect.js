// Login ke baad `?next=` par jane se pehle check: sirf apni site ka relative path allow hai
// (open-redirect se bachne ke liye). "//evil.com", "/\evil.com", "https://..." sab reject.
export function safeRedirect(next, fallback = "/account/profile") {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.includes("\\") || /[\u0000-\u001f]/.test(next)) return fallback;
  if (next === "/login" || next.startsWith("/login?") || next.startsWith("/register")) return fallback;
  return next;
}
