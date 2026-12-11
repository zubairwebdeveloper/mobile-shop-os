// Server component se Client Component ko sirf "plain" data bheja ja sakta hai.
// Firestore ka Timestamp ek class hai ({_seconds, _nanoseconds}), is liye Next.js error deta hai:
// "Only plain objects ... can be passed to Client Components". Yeh helper har Timestamp/Date ko ISO string
// bana deta hai (aur class instances ko plain objects), taake data bephikr bheja ja sake.
export function toPlain(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== "object") return value;
  if (typeof value.toDate === "function") return value.toDate().toISOString(); // Firestore Timestamp
  if (Array.isArray(value)) return value.map(toPlain);
  if (typeof value._seconds === "number" && typeof value._nanoseconds === "number") {
    return new Date(value._seconds * 1000 + Math.floor(value._nanoseconds / 1e6)).toISOString();
  }
  const out = {};
  for (const [k, v] of Object.entries(value)) out[k] = toPlain(v);
  return out;
}
