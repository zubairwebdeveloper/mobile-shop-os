export const DEFAULT_WARRANTY_MONTHS = 12;

export function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last)); // 31 Jan + 1 mahina = 28/29 Feb
  return d;
}

export function warrantyStatus(endsAt, now = new Date(), voided = false) {
  if (voided) return "void";
  return new Date(endsAt).getTime() >= new Date(now).getTime() ? "active" : "expired";
}
