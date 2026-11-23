import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { currentContext } from "@/lib/tenant/context";
import { buildSite } from "@/lib/tenant/site";

// Request ka site config (branding + asli origin). Platform host par platform ki apni branding.
export const currentSite = cache(async () => {
  const [ctx, h] = await Promise.all([currentContext(), headers()]);
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (process.env.NODE_ENV === "production" ? "https" : "http");
  const origin = host ? `${proto}://${host}` : undefined;
  const base = ctx.base ?? "";
  const url = origin ? `${origin}${base}` : undefined;
  if (ctx.kind === "tenant") return buildSite(ctx.tenant, { url, base });
  return { ...buildSite(null, { url }), name: "Zubair Shop Cloud", shortName: "Shop Cloud", tagline: "Launch your mobile shop online in minutes.", description: "A ready-made online store, shop management, warranty and repair tracking for mobile shops." };
});
