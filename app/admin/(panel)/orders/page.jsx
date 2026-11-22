import { OrdersTable } from "@/components/admin/orders-table";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminOrders } from "@/services/server/admin-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  await requireAdminPage("orders.view");
  const orders = await listAdminOrders();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Orders</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so there are no orders to show.
        </p>
      )}
      <OrdersTable orders={orders} editable={isAdminConfigured} />
    </div>
  );
}
