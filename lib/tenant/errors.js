// Tenant error (server-only nahi, taake routes import kar sakein).
export class TenantError extends Error {
  constructor(code, message) {
    super(message ?? code);
    this.name = "TenantError";
    this.code = code; // NO_TENANT | SUSPENDED
  }
}

// HTTP mapping: shop suspended = 503, jis address par shop hi nahi = 404.
export const tenantErrorStatus = (e) => (e?.code === "SUSPENDED" ? 503 : 404);
export const isTenantError = (e) => e instanceof TenantError || e?.name === "TenantError";
