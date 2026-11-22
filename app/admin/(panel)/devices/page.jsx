import { DevicesClient } from "@/components/admin/devices-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminProducts } from "@/services/server/admin-data";
import { listDevices } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Devices (IMEI)" };

export default async function Page() {
  await requireAdminPage("devices.manage");
  const [devices, products] = await Promise.all([listDevices(), listAdminProducts()]);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Devices (IMEI)</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <DevicesClient devices={devices} products={products.map((p) => ({ id: p.id, name: p.name }))} editable={isAdminConfigured} />
    </div>
  );
}
