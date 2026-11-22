import { AiHub } from "@/components/ai/ai-hub";
import { PageHeader } from "@/components/shared/page-header";
import { isAiConfigured } from "@/lib/ai/config";

export const metadata = {
  title: "AI Phone Advisor",
  description: "Smart search, budget advice and phone comparison powered by AI, using our real catalog.",
};

export default function AiPage() {
  return (
    <>
      <PageHeader
        title="AI phone advisor"
        description="Describe what you need. AI picks from our real catalog; prices and stock are always the live ones."
        crumbs={[{ label: "AI advisor" }]}
      />
      <div className="container-page py-10">
        {isAiConfigured() ? (
          <AiHub />
        ) : (
          <p role="status" className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            The AI advisor is not switched on yet. Browse the <a href="/shop" className="font-semibold text-primary underline">shop</a> or use the
            phone <a href="/finder" className="font-semibold text-primary underline">finder</a> meanwhile.
          </p>
        )}
      </div>
    </>
  );
}
