import Link from "next/link";
import { Search, ShoppingBag, Sparkles } from "lucide-react";
import { AiHub } from "@/components/ai/ai-hub";
import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { isAiConfigured } from "@/lib/ai/config";

export const metadata = {
  title: "AI Phone Advisor",
  description:
    "Smart search, budget advice and phone comparison powered by AI, using our real catalog.",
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
          <div
            role="status"
            className="mx-auto max-w-xl rounded-2xl border border-dashed p-8 text-center"
          >
            <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <p className="font-semibold">
              The AI advisor is not switched on yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse the shop or use the phone finder in the meantime.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/shop" className={buttonVariants()}>
                <ShoppingBag className="size-4" aria-hidden="true" /> Browse the
                shop
              </Link>
              <Link
                href="/finder"
                className={buttonVariants({ variant: "outline" })}
              >
                <Search className="size-4" aria-hidden="true" /> Phone finder
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
