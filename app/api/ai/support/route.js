import { aiRoute } from "@/lib/ai/handler";
import { generateJson } from "@/lib/ai/gemini";
import { allowedPrices, sanitizeAiText } from "@/lib/ai/facts";
import { BASE_RULES, SCHEMAS } from "@/lib/ai/prompts";
import { verifyBearer } from "@/lib/auth/verify-request";
import { supportSchema } from "@/lib/validations/ai";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from "@/lib/constants/commerce";
import { getCatalogProducts } from "@/services/server/catalog";
import { getOwnOrderFacts, getStorePolicyFacts } from "@/services/server/ai-context";

// AI Customer Support: store policies + FAQ. Agar customer logged-in hai (Bearer token) to sirf
// USKE apne orders ka safe summary milta hai. Token na ho to order ki koi info nahi.
export const POST = aiRoute({
  name: "support",
  schema: supportSchema,
  handler: async ({ input, request }) => {
    let uid = null;
    if (request.headers.get("authorization")) {
      uid = (await verifyBearer(request).catch(() => null))?.uid ?? null;
    }
    const [orders, products, policy] = await Promise.all([getOwnOrderFacts(uid), getCatalogProducts(), getStorePolicyFacts()]);

    const out = await generateJson({
      system: `${BASE_RULES}\nYou are customer support. Answer only from STORE FACTS and CUSTOMER ORDERS. For order questions: ${
        uid ? "use the CUSTOMER ORDERS block" : "tell the customer to sign in first, you cannot see any order details"
      }. You cannot change, cancel or refund orders: set handoff=true and point to the contact page for those or when you are unsure.\n\n${policy}\n\n${orders.text}`,
      messages: input.messages,
      schema: SCHEMAS.support,
    });

    const allowed = allowedPrices(products);
    [...orders.prices, SHIPPING_FEE, FREE_SHIPPING_THRESHOLD].forEach((p) => allowed.add(p));
    return { reply: sanitizeAiText(out.reply, allowed), handoff: !!out.handoff, signedIn: !!uid };
  },
});
