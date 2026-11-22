import { aiRoute, AiRouteError } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { allowedPrices, productFactLine, sanitizeAiText } from "@/lib/ai/facts";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { compareSchema } from "@/lib/validations/ai";
import { getCatalogProducts } from "@/services/server/catalog";

// AI Phone Comparison: sirf chune hue 2-3 products, unke asli specs par.
export const POST = aiRoute({
  name: "compare",
  schema: compareSchema,
  handler: async ({ input }) => {
    const products = await getCatalogProducts();
    const ids = [...new Set(input.productIds)];
    const chosen = ids.map((id) => products.find((p) => p.id === id));
    if (ids.length < 2 || chosen.some((p) => !p)) throw new AiRouteError(404, "NOT_FOUND", "One of the products was not found.");

    const out = await generateJson({
      system: `${BASE_RULES}\nCompare ONLY these products, strictly from their listed specs. For each give 2-3 short pros and 1-3 short cons relative to the others, then a one-paragraph verdict about who should buy which.\n\nPRODUCTS TO COMPARE:\n${chosen.map(productFactLine).join("\n")}`,
      messages: [{ role: "user", text: "Compare these phones." }],
      schema: SCHEMAS.compare,
      maxOutputTokens: 1100,
    });

    const allowed = allowedPrices(products);
    const clean = (t) => sanitizeAiText(t, allowed);
    const byId = new Map((out.products ?? []).map((p) => [p.productId, p]));
    return {
      summary: clean(out.summary),
      products: ids.map((id) => ({
        productId: id,
        pros: (byId.get(id)?.pros ?? []).slice(0, 4).map(clean),
        cons: (byId.get(id)?.cons ?? []).slice(0, 4).map(clean),
      })),
      verdict: clean(out.verdict),
    };
  },
});
