import "server-only";
import { getAdminAuth, isAdminConfigured } from "@/lib/firebase/admin";

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Authorization: Bearer <Firebase ID token> verify karta hai. Koi role check nahi (RBAC Phase 09).
export async function verifyBearer(request) {
  if (!isAdminConfigured) throw new ApiError(503, "BACKEND_NOT_CONFIGURED", "The store backend is not configured yet.");
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw new ApiError(401, "UNAUTHENTICATED", "Please sign in to continue.");
  try {
    return await getAdminAuth().verifyIdToken(token);
  } catch {
    throw new ApiError(401, "INVALID_TOKEN", "Your session has expired. Please sign in again.");
  }
}
