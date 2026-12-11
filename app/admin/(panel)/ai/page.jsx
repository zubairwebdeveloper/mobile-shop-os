import { Sparkles } from "lucide-react";
import { AiAdminClient } from "@/components/admin/ai-admin-client";
import { AdminPageHeader, ReadOnlyNote } from "@/components/admin/page-header";
import { isAiConfigured } from "@/lib/ai/config";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { listAdminProducts } from "@/services/server/admin-data";
import { requireAdminPage } from "@/lib/auth/admin-session";

export const metadata = { title: "AI assistant" };

export default async function AdminAiPage() {
  await requireAdminPage("ai.use");
  const products = await listAdminProducts();
  const ready = isAiConfigured();
  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Sparkles}
        title="AI assistant"
        description="Ask questions about your shop, get sales insights and draft product descriptions. AI only comments on numbers your server computed."
        badge={ready ? "AI on" : "AI off"}
        editable={ready && isAdminConfigured}
      />
      {!ready ? (
        <ReadOnlyNote>
          Set <code>GEMINI_API_KEY</code> in <code>.env.local</code> and restart
          to switch on the AI tools.
        </ReadOnlyNote>
      ) : (
        <AiAdminClient
          products={products.map((p) => ({ id: p.id, name: p.name }))}
          editable={isAdminConfigured}
        />
      )}
    </div>
  );
}
