import { Smartphone } from "lucide-react";
import { DevicesClient } from "@/components/admin/devices-client";
import { AdminPageHeader, ReadOnlyNote } from "@/components/admin/page-header";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminProducts } from "@/services/server/admin-data";
import { listDevices } from "@/services/server/shop-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Devices (IMEI)" };

export default async function Page() {
  await requireAdminPage("devices.manage");
  const [devices, products] = await Promise.all([
    listDevices(),
    listAdminProducts(),
  ]);
  const count = Array.isArray(devices) ? devices.length : 0;
  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Smartphone}
        title="Devices (IMEI)"
        description="Track every phone by IMEI from purchase to sale, so warranty and returns are always traceable."
        badge={
          <>
            <b className="tabular-nums">{count}</b> device
            {count === 1 ? "" : "s"}
          </>
        }
        editable={isAdminConfigured}
      />
      {!isAdminConfigured && (
        <ReadOnlyNote>
          Firebase Admin is not configured, so this section is empty and
          read-only.
        </ReadOnlyNote>
      )}
      <DevicesClient
        devices={devices}
        products={products.map((p) => ({ id: p.id, name: p.name }))}
        editable={isAdminConfigured}
      />
    </div>
  );
}
