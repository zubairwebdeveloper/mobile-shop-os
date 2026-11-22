export const MOVEMENT_TYPES = ["sale", "purchase", "adjustment", "cancel_restock"];

// Stock history ki ek entry. balanceAfter = us waqt ka stock (audit ke liye).
export function movementDoc({ tenantId, productId, productName = "", type, delta, balanceAfter, ref = "", reason = "", createdAt }) {
  return { tenantId, productId, productName, type, delta, balanceAfter, ref, reason, createdAt };
}
