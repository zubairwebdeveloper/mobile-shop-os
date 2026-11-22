import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { can } from "@/lib/auth/rbac";
import { getLowStockCount } from "@/services/server/shop-data";

// Har admin page se pehle session + active staff check. (Mutations aur har page apni permission khud verify karte hain.)
export default async function PanelLayout({ children }) {
  const session = await requireAdminPage();
  const lowStockCount = can(session, "inventory.view") ? await getLowStockCount().catch(() => 0) : 0;
  return (
    <AdminShell lowStockCount={lowStockCount} permissions={session.permissions} user={{ email: session.email, role: session.role }}>
      {children}
    </AdminShell>
  );
}
