export const REPAIR_FLOW = {
  requested: ["received", "cancelled"], // customer ne online book kiya, device abhi shop mein nahi aaya
  received: ["diagnosing", "cancelled"],
  diagnosing: ["waiting_parts", "repaired", "cancelled"],
  waiting_parts: ["repaired", "cancelled"],
  repaired: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const REPAIR_LABELS = {
  requested: "Booked online",
  received: "Received",
  diagnosing: "Diagnosing",
  waiting_parts: "Waiting for parts",
  repaired: "Repaired",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const REPAIR_STATUSES = Object.keys(REPAIR_FLOW);
export const nextRepairStatuses = (from) => REPAIR_FLOW[from] ?? [];
export const canRepairTransition = (from, to) => nextRepairStatuses(from).includes(to);
