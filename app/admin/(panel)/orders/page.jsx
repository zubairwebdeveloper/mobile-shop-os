import { AlertTriangle, Info, ShoppingBag } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { OrdersTable } from "@/components/admin/orders-table";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminOrders } from "@/services/server/admin-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  await requireAdminPage("orders.view");

  // Firestore fail ho to poora page crash hone ke bajaye saaf message dikhao.
  let orders = [];
  let loadFailed = false;
  try {
    const result = await listAdminOrders();
    orders = Array.isArray(result) ? result : [];
  } catch (err) {
    console.error("Could not load orders", err);
    loadFailed = true;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ShoppingBag}
        title="Orders"
        description="Confirm new orders, verify payments, assign IMEIs and move each order through shipping and delivery."
        count={orders.length}
        noun="order"
        editable={isAdminConfigured}
      />

      {!isAdminConfigured && (
        <p
          role="note"
          className="flex items-start gap-2 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-4 text-sm text-muted-foreground"
        >
          <Info
            className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          Firebase Admin is not configured, so there are no orders to show.
        </p>
      )}

      {loadFailed && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          Could not load orders. Refresh the page to try again.
        </p>
      )}

      {/* OrdersTable khali list par kuch render nahi karta, is liye khali page ke liye message yahan hai. */}
      {orders.length === 0 && isAdminConfigured && !loadFailed ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No orders yet. New orders from your store will appear here.
        </p>
      ) : (
        <OrdersTable orders={orders} editable={isAdminConfigured} />
      )}
    </div>
  );
}
