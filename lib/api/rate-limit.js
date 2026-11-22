// Chhota in-memory sliding-window limiter. Sirf ek server instance ke andar kaam karta hai
// (serverless par har instance ka apna counter), isliye ye best-effort hai. Production mein
// shared store (Upstash/Redis) ya Firebase App Check enforcement lagayein - Phase 10.
const buckets = new Map();

export function rateLimit(key, { limit = 5, windowMs = 60_000, now = Date.now() } = {}) {
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}

export function __resetRateLimit() {
  buckets.clear();
}
