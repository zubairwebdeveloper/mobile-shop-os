// Notification document (server banata hai). Customer client sirf `read` flag badal sakta hai.
export const NOTIFICATION_TYPES = ["order", "repair", "ticket", "tradein", "warranty", "review", "general"];

export function notificationDoc({ tenantId, userId, type, title, body = "", link = "", createdAt }) {
  return { tenantId, userId, type, title: String(title).slice(0, 120), body: String(body).slice(0, 300), link, read: false, createdAt };
}
