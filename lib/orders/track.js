// Order tracking (pure): phone match aur public view. Customer sirf reference + apna phone se dekh sakta hai.
export const digitsTail = (v) => String(v ?? "").replace(/\D/g, "").slice(-10);

export function phoneMatches(stored, given) {
  const a = digitsTail(stored);
  const b = digitsTail(given);
  return a.length === 10 && a === b;
}

export const TRACK_STEPS = ["pending", "confirmed", "shipped", "delivered"];
