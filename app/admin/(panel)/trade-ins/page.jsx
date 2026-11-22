import { TradeInsAdminClient } from "@/components/admin/tradeins-client";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listTradeIns } from "@/services/server/support-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "Trade-in requests" };

export default async function Page() {
  await requireAdminPage("tradeins.manage");
  const data = await listTradeIns();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Trade-in requests</h1>
      {!isAdminConfigured && (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Firebase Admin is not configured, so this section is empty and read-only.
        </p>
      )}
      <TradeInsAdminClient items={data} editable={isAdminConfigured} />
    </div>
  );
}
