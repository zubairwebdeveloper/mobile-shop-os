import { aiRoute } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { adminAssistantSchema } from "@/lib/validations/ai";
import { getAdminFacts } from "@/services/server/ai-context";

// AI Admin Assistant: staff session + ai.use permission zaroori. Sirf server-computed store numbers par jawab deta hai.
export const POST = aiRoute({
  name: "admin-assistant",
  schema: adminAssistantSchema,
  auth: "admin",
  limit: 10,
  handler: async ({ input }) => {
    const { text } = await getAdminFacts(30);
    const out = await generateJson({
      system: `${BASE_RULES}\nYou are the shop owner's business assistant. Answer the owner's question using ONLY the STORE NUMBERS below. Quote numbers exactly as given; never calculate new figures, forecast, or guess. If the data does not contain the answer, say so and suggest which admin page (Reports, Inventory, Orders, Repairs) to check.\n\n${text}`,
      messages: [{ role: "user", text: input.question }],
      schema: SCHEMAS.answer,
    });
    return { answer: String(out.answer ?? "").trim() };
  },
});
