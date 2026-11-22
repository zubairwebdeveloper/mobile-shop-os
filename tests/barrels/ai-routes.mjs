// Test barrel
import { POST as r0 } from "@/app/api/ai/assistant/route";
import { POST as r1 } from "@/app/api/ai/recommend/route";
import { POST as r2 } from "@/app/api/ai/compare/route";
import { POST as r3 } from "@/app/api/ai/budget/route";
import { POST as r4 } from "@/app/api/ai/search/route";
import { POST as r5 } from "@/app/api/ai/reviews/route";
import { POST as r6 } from "@/app/api/ai/support/route";
import { POST as r7 } from "@/app/api/ai/admin/assistant/route";
import { POST as r8 } from "@/app/api/ai/admin/insights/route";
import { POST as r9 } from "@/app/api/ai/admin/description/route";
export const R={"assistant":r0,"recommend":r1,"compare":r2,"budget":r3,"search":r4,"reviews":r5,"support":r6,"admin/assistant":r7,"admin/insights":r8,"admin/description":r9};
export * from "@/lib/ai/facts";
export * from "@/lib/ai/search-filter";
export * from "@/lib/validations/ai";
export { __resetRateLimit } from "@/lib/api/rate-limit";
export { getAllProducts } from "@/services/catalog";
