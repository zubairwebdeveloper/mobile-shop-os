// Shop ke payment methods (pure). COD hamesha available rehta hai agar baqi sab off hon.
// Account details customer ko checkout par dikhti hain, isliye public hain (secret/API key yahan kabhi nahi).
export const PAYMENT_METHODS = {
  cod: { label: "Cash on Delivery", short: "COD", manual: false },
  bank: { label: "Bank transfer", short: "Bank", manual: true },
  easypaisa: { label: "Easypaisa", short: "Easypaisa", manual: true },
  jazzcash: { label: "JazzCash", short: "JazzCash", manual: true },
};
export const PAYMENT_IDS = Object.keys(PAYMENT_METHODS);
export const MANUAL_IDS = PAYMENT_IDS.filter((id) => PAYMENT_METHODS[id].manual);

const s = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

// Firestore branding/payments (kuch bhi ho sakta hai) -> safe config. Kuch set na ho to sirf COD on.
export function normalizePayments(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const out = {};
  for (const id of PAYMENT_IDS) {
    const m = r[id] && typeof r[id] === "object" ? r[id] : {};
    out[id] = {
      enabled: id === "cod" ? m.enabled !== false : m.enabled === true,
      title: s(m.title, 60), // bank name / account title
      account: s(m.account, 60), // account number / IBAN / mobile number
      name: s(m.name, 60), // account holder
      instructions: s(m.instructions, 200),
    };
  }
  // Manual method bina account number ke enable nahi ho sakta.
  for (const id of MANUAL_IDS) if (!out[id].account) out[id].enabled = false;
  if (!PAYMENT_IDS.some((id) => out[id].enabled)) out.cod.enabled = true;
  return out;
}

export const enabledMethods = (cfg) => PAYMENT_IDS.filter((id) => normalizePayments(cfg)[id].enabled);
export const paymentLabel = (id) => PAYMENT_METHODS[id]?.label ?? "Cash on Delivery";

// Order ka payment status text (customer + admin).
export function paymentStatusLabel(method, status) {
  if (status === "paid") return "Paid";
  return method && method !== "cod" ? "Awaiting payment verification" : "Unpaid - pay on delivery";
}
