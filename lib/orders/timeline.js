// Order tracking timeline. statusHistory (Phase 08 se) ho to wahi; purane orders ke liye
// createdAt + maujooda status se banti hai.
const STEPS = ["pending", "confirmed", "shipped", "delivered"];
const LABEL = { pending: "Order placed", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };

export function buildTimeline({ statusKey, createdAt, statusHistory }) {
  const done = new Map();
  for (const h of statusHistory ?? []) if (!done.has(h.status)) done.set(h.status, h.at ?? null);
  if (!done.has("pending")) done.set("pending", createdAt);

  if (statusKey === "cancelled") {
    const steps = STEPS.filter((s) => done.has(s)).map((s) => ({ key: s, label: LABEL[s], at: done.get(s), state: "done" }));
    steps.push({ key: "cancelled", label: LABEL.cancelled, at: done.get("cancelled") ?? null, state: "cancelled" });
    return steps;
  }
  const currentIdx = STEPS.indexOf(statusKey);
  return STEPS.map((s, i) => ({
    key: s,
    label: LABEL[s],
    at: done.get(s) ?? null,
    state: i < currentIdx ? "done" : i === currentIdx ? "current" : "upcoming",
  }));
}
