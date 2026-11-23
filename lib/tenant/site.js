import { ANNOUNCEMENT, SITE } from "@/lib/constants/site";
import { normalizeTheme } from "@/lib/theme/presets";
import { normalizePayments } from "@/lib/payments/methods";
import { normalizeInstallments } from "@/lib/payments/installments";

// SITE (default/zubair-mobile) + tenant.branding (override). Pure; server aur client dono use karte hain.
// Branding sirf text/contact; kuch missing ho to SITE ki default value rehti hai.
const str = (v, max) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

// Announcement: shop ki apni. Default/legacy shop ko purani default line milti hai; naye shops ko kuch nahi (jab tak khud na lagayein).
function buildAnnouncement(tenant) {
  const a = tenant?.branding?.announcement;
  const legacy = !tenant || tenant.legacy;
  if (!a || typeof a !== "object") return legacy ? { enabled: true, text: ANNOUNCEMENT.text, ctaLabel: ANNOUNCEMENT.cta.label, ctaHref: ANNOUNCEMENT.cta.href } : { enabled: false, text: "", ctaLabel: "", ctaHref: "" };
  const href = typeof a.ctaHref === "string" && /^\/[A-Za-z0-9/_\-?=&#.]*$|^https:\/\/\S+$/.test(a.ctaHref) ? a.ctaHref.slice(0, 300) : "";
  return { enabled: a.enabled === true && !!str(a.text, 160), text: str(a.text, 160) ?? "", ctaLabel: str(a.ctaLabel, 30) ?? "", ctaHref: href };
}

export function buildSite(tenant, { url, base = "" } = {}) {
  const b = tenant?.branding ?? {};
  const name = str(b.name, 60) ?? (tenant && !tenant.legacy ? tenant.name : undefined) ?? SITE.name;
  return {
    ...SITE,
    name,
    shortName: str(b.shortName, 40) ?? name,
    tagline: str(b.tagline, 120) ?? SITE.tagline,
    description: str(b.description, 300) ?? SITE.description,
    url: url ?? SITE.url,
    base, // "/shop/<slug>" jab path-based mode ho, warna ""
    contact: {
      phone: str(b.contact?.phone, 40) ?? SITE.contact.phone,
      email: str(b.contact?.email, 100) ?? SITE.contact.email,
      address: str(b.contact?.address, 160) ?? SITE.contact.address,
    },
    logo: /^https:\/\/[^\s]+$/.test(b.logo ?? "") ? b.logo.slice(0, 500) : "",
    whatsapp: str(b.whatsapp, 20) ?? process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
    announcement: buildAnnouncement(tenant),
    theme: normalizeTheme(tenant?.branding?.theme),
    payments: normalizePayments(tenant?.payments),
    installments: normalizeInstallments(tenant?.installments),
    tenantId: tenant?.id ?? null,
  };
}
