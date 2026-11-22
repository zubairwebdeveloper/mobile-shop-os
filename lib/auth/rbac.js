// Pure RBAC (koi server/Firebase import nahi) taake tests aur client UI dono use kar sakein.
// Roles + granular permissions. SUPER_ADMIN ke paas hamesha sab kuch hai.

export const ROLES = ["SUPER_ADMIN", "MANAGER", "SALES", "INVENTORY", "SUPPORT"];

export const ROLE_LABELS = {
  SUPER_ADMIN: "Super admin",
  MANAGER: "Manager",
  SALES: "Sales",
  INVENTORY: "Inventory",
  SUPPORT: "Support",
};

export const PERMISSIONS = {
  "dashboard.view": "View dashboard",
  "products.view": "View products",
  "products.manage": "Edit products",
  "orders.view": "View orders",
  "orders.manage": "Update order status",
  "inventory.view": "View inventory",
  "inventory.manage": "Adjust stock",
  "purchases.manage": "Manage purchases",
  "suppliers.manage": "Manage suppliers",
  "devices.manage": "Manage devices (IMEI)",
  "warranties.view": "View warranties",
  "repairs.manage": "Manage repairs",
  "support.manage": "Answer support tickets",
  "tradeins.manage": "Manage trade-ins",
  "reviews.moderate": "Moderate reviews",
  "content.manage": "Manage coupons, FAQs and blog",
  "settings.manage": "Manage shop branding and view plan",
  "reports.view": "View financial reports",
  "ai.use": "Use AI admin tools",
  "staff.manage": "Manage staff",
  "audit.view": "View audit log",
};

// Ye permissions kabhi override se kisi aur ko nahi milti, sirf SUPER_ADMIN ke paas hain.
export const SUPER_ONLY = ["staff.manage", "audit.view"];

const ALL = Object.keys(PERMISSIONS);
const OPS = ALL.filter((p) => !SUPER_ONLY.includes(p));

export const ROLE_DEFAULTS = {
  SUPER_ADMIN: ALL,
  MANAGER: OPS,
  SALES: ["dashboard.view", "products.view", "orders.view", "orders.manage", "inventory.view", "devices.manage", "warranties.view", "tradeins.manage", "ai.use"],
  INVENTORY: ["dashboard.view", "products.view", "inventory.view", "inventory.manage", "purchases.manage", "suppliers.manage", "devices.manage", "warranties.view"],
  SUPPORT: ["dashboard.view", "orders.view", "warranties.view", "repairs.manage", "support.manage", "tradeins.manage", "reviews.moderate"],
};

export const isRole = (r) => ROLES.includes(r);
export const isPermission = (p) => Object.hasOwn(PERMISSIONS, p);

// Staff doc se effective permissions: SUPER_ADMIN = sab; warna explicit `permissions` list (agar hai)
// warna role defaults. Unknown permissions aur SUPER_ONLY (non-super ke liye) hamesha filter hoti hain.
export function effectivePermissions(role, override) {
  if (role === "SUPER_ADMIN") return [...ALL];
  if (!isRole(role)) return [];
  const base = Array.isArray(override) ? override : ROLE_DEFAULTS[role];
  return [...new Set(base.filter((p) => isPermission(p) && !SUPER_ONLY.includes(p)))];
}

export const can = (session, permission) => !!session && Array.isArray(session.permissions) && session.permissions.includes(permission);

// Sidebar/page ke liye: har route ko kaunsi permission chahiye.
export const ROUTE_PERMISSIONS = {
  "/admin": "dashboard.view",
  "/admin/products": "products.view",
  "/admin/orders": "orders.view",
  "/admin/inventory": "inventory.view",
  "/admin/purchases": "purchases.manage",
  "/admin/suppliers": "suppliers.manage",
  "/admin/devices": "devices.manage",
  "/admin/warranties": "warranties.view",
  "/admin/repairs": "repairs.manage",
  "/admin/tickets": "support.manage",
  "/admin/trade-ins": "tradeins.manage",
  "/admin/reviews": "reviews.moderate",
  "/admin/categories": "content.manage",
  "/admin/coupons": "content.manage",
  "/admin/faqs": "content.manage",
  "/admin/blog": "content.manage",
  "/admin/settings": "settings.manage",
  "/admin/reports": "reports.view",
  "/admin/ai": "ai.use",
  "/admin/staff": "staff.manage",
  "/admin/audit": "audit.view",
};
