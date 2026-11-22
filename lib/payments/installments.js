// Installment plans (sirf maloomati calculator: shop khud approve/collect karti hai). Pure.
const int = (v, lo, hi, d) => (Number.isInteger(Number(v)) && Number(v) >= lo && Number(v) <= hi ? Number(v) : d);
const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) && Number(v) >= lo && Number(v) <= hi ? Math.round(Number(v) * 10) / 10 : d);

export const DEFAULT_PLANS = [
  { months: 3, markupPct: 5 },
  { months: 6, markupPct: 10 },
  { months: 12, markupPct: 20 },
];

export function normalizeInstallments(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const plans = (Array.isArray(r.plans) ? r.plans : DEFAULT_PLANS)
    .slice(0, 4)
    .map((p) => ({ months: int(p?.months, 2, 24, 0), markupPct: num(p?.markupPct, 0, 60, 0) }))
    .filter((p) => p.months > 0);
  return { enabled: r.enabled === true && plans.length > 0, minPrice: int(r.minPrice, 0, 10_000_000, 20000), plans };
}

// price -> [{months, monthly, total, markupPct}] (monthly upar round)
export function installmentOptions(price, cfg) {
  const c = normalizeInstallments(cfg);
  if (!c.enabled || !(price >= c.minPrice) || !Number.isFinite(price)) return [];
  return c.plans.map((p) => {
    const total = Math.round(price * (1 + p.markupPct / 100));
    return { months: p.months, markupPct: p.markupPct, total, monthly: Math.ceil(total / p.months) };
  });
}
