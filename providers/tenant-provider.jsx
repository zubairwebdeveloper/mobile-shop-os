"use client";

import { createContext, useContext } from "react";
import { SITE } from "@/lib/constants/site";
import { setClientBase, setClientTenantId } from "@/services/firebase/tenant-path";

const SiteContext = createContext({ ...SITE, whatsapp: "", tenantId: null });
const TenantIdContext = createContext(null);

// Server se aaya hua tenant + branding. Tenant id render par hi set hota hai, taake child effects (cart/wishlist
// sync, account queries) hamesha sahi tenant ke paths par chalein.
export function TenantProvider({ tenantId, site, children }) {
  if (tenantId) setClientTenantId(tenantId);
  setClientBase(site?.base ?? "");
  return (
    <TenantIdContext.Provider value={tenantId ?? null}>
      <SiteContext.Provider value={site}>{children}</SiteContext.Provider>
    </TenantIdContext.Provider>
  );
}

export const useSite = () => useContext(SiteContext);
// Path-based mode mein "/shop/<slug>", warna "". Links ke liye: href={withBase(base, "/login")}.
export const useBase = () => useContext(SiteContext).base ?? "";
// null = platform host (koi shop nahi): wahan cart/wishlist sync waghera nahi chalna chahiye.
export const useTenantId = () => useContext(TenantIdContext);
