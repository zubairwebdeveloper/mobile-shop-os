// Order status workflow. Terminal states (delivered, cancelled) se aage koi transition nahi.
export const STATUS_FLOW = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const nextStatuses = (from) => STATUS_FLOW[from] ?? [];
export const canTransition = (from, to) => nextStatuses(from).includes(to);
