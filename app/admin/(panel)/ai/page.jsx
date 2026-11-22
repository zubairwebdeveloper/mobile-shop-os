import { AiAdminClient } from "@/components/admin/ai-admin-client";
import { isAiConfigured } from "@/lib/ai/config";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminProducts } from "@/services/server/admin-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "AI assistant" };

export default async function AdminAiPage() {
  await requireAdminPage("ai.use");
  const products = await listAdminProducts();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">AI assistant</h1>
      {!isAiConfigured() ? (
        <p role="note" className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Set <code>GEMINI_API_KEY</code> in <code>.env.local</code> and restart to switch on the AI tools.
        </p>
      ) : (
        <AiAdminClient products={products.map((p) => ({ id: p.id, name: p.name }))} editable={isAdminConfigured} />
      )}
    </div>
  );
}
