import { aiRoute } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { allowedPrices, catalogFacts, sanitizeAiText, validIds } from "@/lib/ai/facts";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { assistantSchema } from "@/lib/validations/ai";
import { getCatalogProducts } from "@/services/server/catalog";

// AI Shopping Assistant: catalog ke asli data se sawalon ke jawab + product suggestions.
export const POST = aiRoute({
  name: "assistant",
  schema: assistantSchema,
  handler: async ({ input }) => {
    const products = await getCatalogProducts();
    const out = await generateJson({
      system: `${BASE_RULES}\nYou help customers choose phones and accessories. Suggest at most 3 products, by id, in productIds.\n\n${catalogFacts(products)}`,
      messages: input.messages,
      schema: SCHEMAS.chat,
    });
    const allowed = allowedPrices(products);
    return { reply: sanitizeAiText(out.reply, allowed), productIds: validIds(out.productIds, products, 3) };
  },
});
