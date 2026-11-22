import { aiRoute, AiRouteError } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { allowedPrices, catalogFacts, productFactLine, sanitizeAiText, validIds } from "@/lib/ai/facts";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { recommendSchema } from "@/lib/validations/ai";
import { getCatalogProducts } from "@/services/server/catalog";

// AI Product Recommendations: is product ke saath / is jaisi cheezein.
export const POST = aiRoute({
  name: "recommend",
  schema: recommendSchema,
  handler: async ({ input }) => {
    const products = await getCatalogProducts();
    const base = products.find((p) => p.id === input.productId);
    if (!base) throw new AiRouteError(404, "NOT_FOUND", "Product not found.");
    const others = products.filter((p) => p.id !== base.id && p.inStock);

    const out = await generateJson({
      system: `${BASE_RULES}\nPick up to 3 products from the CATALOG that suit a customer who is looking at the BASE product (alternatives or good upgrades). Explain each in one sentence.\n\nBASE PRODUCT: ${productFactLine(base)}\n\n${catalogFacts(others)}`,
      messages: [{ role: "user", text: "Recommend products for me." }],
      schema: SCHEMAS.picks,
    });

    const allowed = allowedPrices(products);
    const ids = validIds(out.items?.map((i) => i.productId), others, 3);
    const reasons = new Map((out.items ?? []).map((i) => [i.productId, i.reason]));
    return {
      summary: sanitizeAiText(out.summary, allowed),
      items: ids.map((id) => ({ productId: id, reason: sanitizeAiText(reasons.get(id), allowed) })),
    };
  },
});
