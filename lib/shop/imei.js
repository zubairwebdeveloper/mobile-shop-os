// IMEI = 15 digits, aakhri digit Luhn check digit hai. Serial number alag cheez hai (free text).
export function isValidImei(value) {
  const s = String(value ?? "").trim();
  if (!/^\d{15}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(s[14 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

// Textarea ("ek line mein ek IMEI") -> saaf list (trim, khali lines hata kar).
export const parseImeiLines = (text) =>
  String(text ?? "")
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
