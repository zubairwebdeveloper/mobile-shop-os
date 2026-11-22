import { aiRoute } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { adminInsightsSchema } from "@/lib/validations/ai";
import { getAdminFacts } from "@/services/server/ai-context";

// AI Sales Insights. Response mein `facts` server ke hain (asli numbers); `insights` AI ka commentary hai.
export const POST = aiRoute({
  name: "admin-insights",
  schema: adminInsightsSchema,
  auth: "admin",
  permission: "reports.view",
  limit: 6,
  handler: async ({ input }) => {
    const { facts, text } = await getAdminFacts(input.days);
    const out = await generateJson({
      system: `${BASE_RULES}\nGive the shop owner a short sales review from STORE NUMBERS only: 2-4 highlights, 1-3 risks, 2-4 concrete actions. Quote numbers exactly as given; never invent figures or forecasts.\n\n${text}`,
      messages: [{ role: "user", text: "Review my shop's performance." }],
      schema: SCHEMAS.insights,
      maxOutputTokens: 900,
    });
    const list = (a, n) => (Array.isArray(a) ? a.slice(0, n).map((t) => String(t).trim()).filter(Boolean) : []);
    return { facts, insights: { highlights: list(out.highlights, 4), risks: list(out.risks, 3), actions: list(out.actions, 4) } };
  },
});
