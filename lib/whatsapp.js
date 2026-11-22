// WhatsApp link (wa.me) - sirf jab NEXT_PUBLIC_WHATSAPP_NUMBER set ho. Business API nahi, click-to-chat hai.
export function normalizeWhatsAppNumber(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return "";
  if (digits.startsWith("0")) return `92${digits.slice(1)}`; // 03xx... -> 923xx...
  return digits;
}

export function whatsAppLink(number, message = "") {
  const n = normalizeWhatsAppNumber(number);
  if (!n) return null;
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
