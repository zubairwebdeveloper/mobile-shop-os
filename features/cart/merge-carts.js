import { MAX_LINE_QTY } from "@/lib/constants/commerce";

// Login par device cart aur server cart ka union. Same key (product+variant) ho to qty = max
// (jod nahi), taake har login par quantity double na ho.
export function mergeCarts(local, remote) {
  const map = new Map();
  for (const item of [...remote, ...local]) {
    const prev = map.get(item.key);
    if (!prev) {
      map.set(item.key, { ...item });
    } else {
      const cap = Math.min(item.maxStock || MAX_LINE_QTY, MAX_LINE_QTY);
      map.set(item.key, { ...prev, ...item, qty: Math.min(Math.max(prev.qty, item.qty), cap) });
    }
  }
  return [...map.values()].slice(0, 50);
}
