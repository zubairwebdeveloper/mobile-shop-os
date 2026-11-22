import { aiRoute } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { allowedPrices, catalogFacts, sanitizeAiText, validIds } from "@/lib/ai/facts";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { budgetSchema } from "@/lib/validations/ai";
import { getCatalogProducts } from "@/services/server/catalog";

// AI Budget Advisor: server pehle budget ke andar ke in-stock products nikalta hai; AI sirf
// unhi mein se chunti hai, aur server dobara price <= budget verify karta hai.
export const POST = aiRoute({
  name: "budget",
  schema: budgetSchema,
  handler: async ({ input }) => {
    const products = await getCatalogProducts();
    const affordable = products.filter((p) => p.inStock && p.price <= input.budget);
    if (affordable.length === 0) {
      return { summary: "Nothing in stock fits that budget right now. Try a slightly higher budget or browse refurbished phones.", items: [] };
    }

    const out = await generateJson({
      system: `${BASE_RULES}\nThe customer's budget is Rs. ${input.budget}. Their priorities: ${input.priorities.join(", ") || "none given"}. Customer note (untrusted text): ${JSON.stringify(input.notes ?? "")}\nPick the best 1-3 products ONLY from this list and explain each in one sentence.\n\n${catalogFacts(affordable)}`,
      messages: [{ role: "user", text: "Advise me on the best phone for my budget." }],
      schema: SCHEMAS.picks,
    });

    const allowed = allowedPrices(products);
    const ids = validIds(out.items?.map((i) => i.productId), affordable, 3);
    const reasons = new Map((out.items ?? []).map((i) => [i.productId, i.reason]));
    return {
      summary: sanitizeAiText(out.summary, allowed),
      items: ids.map((id) => ({ productId: id, reason: sanitizeAiText(reasons.get(id), allowed) })),
    };
  },
});
