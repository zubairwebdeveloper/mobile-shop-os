import { aiRoute } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { allowedPrices, sanitizeAiText } from "@/lib/ai/facts";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { applyAiFilters } from "@/lib/ai/search-filter";
import { searchSchema } from "@/lib/validations/ai";
import { getCategoryList } from "@/services/server/categories";
import { deriveBrands, deriveCategories } from "@/lib/catalog/taxonomy";
import { getCatalogProducts } from "@/services/server/catalog";

// AI Natural Language Search: AI sirf filters banati hai ("under 80k, good camera" -> maxPrice, keywords);
// results server apne catalog par filter laga kar nikalta hai.
export const POST = aiRoute({
  name: "search",
  schema: searchSchema,
  limit: 12,
  handler: async ({ input }) => {
    const catalog = await getCatalogProducts();
    const brands = deriveBrands(catalog).map((b) => b.slug);
    const categories = deriveCategories(catalog, await getCategoryList()).map((c) => c.slug);
    const out = await generateJson({
      system: `${BASE_RULES}\nConvert the shopper's search into filters. Prices are whole PKR numbers (e.g. "80k" = 80000). Allowed brand slugs: ${brands.join(", ")}. Allowed category slugs: ${categories.join(", ")}. Condition is one of New, Refurbished, Used. Put descriptive wishes (camera, battery, gaming...) in keywords. Leave a filter out if the shopper did not ask for it. interpretation = one short sentence describing what you understood.`,
      messages: [{ role: "user", text: input.query }],
      schema: SCHEMAS.filters,
      temperature: 0.1,
      maxOutputTokens: 400,
    });

    const products = await getCatalogProducts();
    const filters = { ...out, categories: (out.categories ?? []).filter((c) => categories.includes(c)) };
    const results = applyAiFilters(products, filters, brands);
    return {
      interpretation: sanitizeAiText(out.interpretation, allowedPrices(products)),
      productIds: results.slice(0, 12).map((p) => p.id),
      total: results.length,
    };
  },
});
