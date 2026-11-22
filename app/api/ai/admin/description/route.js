import { aiRoute, AiRouteError } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { productFactLine, sanitizeAiText } from "@/lib/ai/facts";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { adminDescriptionSchema } from "@/lib/validations/ai";
import { getAdminProductForAi } from "@/services/server/admin-data";

// AI Product Description Generator: sirf draft text wapas karta hai. Save admin ke review ke baad
// alag action se hota hai (AI kabhi seedha product edit nahi karta). Prices description se nikal diye jate hain.
export const POST = aiRoute({
  name: "admin-description",
  schema: adminDescriptionSchema,
  auth: "admin",
  permission: "products.manage",
  limit: 10,
  handler: async ({ input }) => {
    const product = await getAdminProductForAi(input.productId);
    if (!product) throw new AiRouteError(404, "NOT_FOUND", "Product not found.");

    const out = await generateJson({
      system: `${BASE_RULES}\nWrite a ${input.tone} product description (60-120 words) for the store page, plus 3-5 short feature bullets. Use only the product facts below. Do NOT mention price, discounts, stock, warranty length or delivery.\n\nPRODUCT: ${productFactLine(product)}`,
      messages: [{ role: "user", text: "Write the description." }],
      schema: SCHEMAS.description,
      temperature: 0.6,
    });
    const none = new Set();
    return {
      description: sanitizeAiText(out.description, none).slice(0, 1200),
      bullets: (out.bullets ?? []).slice(0, 5).map((b) => sanitizeAiText(b, none)),
    };
  },
});
