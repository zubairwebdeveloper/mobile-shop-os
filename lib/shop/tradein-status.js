export const TRADEIN_LABELS = {
  submitted: "Under review",
  offered: "Offer made",
  accepted: "Offer accepted",
  declined: "Offer declined",
  rejected: "Not eligible",
  completed: "Completed",
  cancelled: "Cancelled",
};

// Kaun kis status se kis par ja sakta hai.
const FLOW = {
  submitted: { staff: ["offered", "rejected"], customer: [] },
  offered: { staff: ["offered", "rejected"], customer: ["accepted", "declined"] }, // staff naya offer de sakta hai
  accepted: { staff: ["completed", "cancelled"], customer: [] },
  declined: { staff: [], customer: [] },
  rejected: { staff: [], customer: [] },
  completed: { staff: [], customer: [] },
  cancelled: { staff: [], customer: [] },
};

export const canTradeInTransition = (from, to, actor) => (FLOW[from]?.[actor] ?? []).includes(to);
