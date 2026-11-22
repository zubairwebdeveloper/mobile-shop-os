// Plans, limits aur features (pure). Billing abhi manual hai: platform admin plan + paidUntil set karta hai.

export const PLAN_IDS = ["starter", "growth", "pro"];

export const PLANS = {
  starter: { name: "Starter", pricePkr: 0, limits: { staff: 2, ordersPerMonth: 100 }, features: { ai: false, reports: false } },
  growth: { name: "Growth", pricePkr: 4999, limits: { staff: 8, ordersPerMonth: 1500 }, features: { ai: true, reports: true } },
  pro: { name: "Pro", pricePkr: 12999, limits: { staff: 50, ordersPerMonth: 20000 }, features: { ai: true, reports: true } },
};

export const TRIAL_DAYS = 14;
export const TENANT_STATUSES = ["trial", "active", "suspended"];

const toMs = (v) => (v instanceof Date ? v.getTime() : typeof v === "string" ? Date.parse(v) : typeof v === "number" ? v : NaN);

// Tenant doc -> abhi kaunsa plan lagu hai.
//  suspended          => band
//  trial (chalu)      => growth jaisi features
//  trial/paid expired => starter limits (downgrade, band nahi)
export function effectivePlan(tenant, now = Date.now()) {
  if (!tenant || tenant.status === "suspended") return { id: null, active: false, ...emptyPlan() };
  const until = toMs(tenant.status === "trial" ? tenant.trialEndsAt : tenant.paidUntil);
  const planId = PLAN_IDS.includes(tenant.plan) ? tenant.plan : "starter";
  if (tenant.status === "trial") {
    return Number.isFinite(until) && until > now
      ? { id: "growth", trial: true, active: true, daysLeft: Math.ceil((until - now) / 86_400_000), ...PLANS.growth }
      : { id: "starter", expired: true, active: true, ...PLANS.starter };
  }
  // status "active": paidUntil set ho to expiry check; set na ho to platform ne lifetime/manual diya hai.
  if (planId !== "starter" && Number.isFinite(until) && until <= now) return { id: "starter", expired: true, active: true, ...PLANS.starter };
  return { id: planId, active: true, ...PLANS[planId] };
}

function emptyPlan() {
  return { name: "Suspended", pricePkr: 0, limits: { staff: 0, ordersPerMonth: 0 }, features: { ai: false, reports: false } };
}

export const planAllows = (plan, feature) => !!plan?.active && plan.features?.[feature] === true;
export const withinLimit = (plan, key, current) => !!plan?.active && current < (plan.limits?.[key] ?? 0);
export const monthKey = (d = new Date()) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
