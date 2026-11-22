"use client";

import { Suspense } from "react";
import { ThemeProvider } from "@/providers/theme-provider";
import { ReduxProvider } from "@/providers/redux-provider";
import { AppShellFallback } from "@/components/layout/app-shell-fallback";
import { AuthProvider } from "@/features/auth/auth-provider";
import { CartSync } from "@/features/cart/cart-sync";
import { WishlistSync } from "@/features/wishlist/wishlist-sync";
import { Toaster } from "@/components/ui/sonner";
import { useTenantId } from "@/providers/tenant-provider";

export function AppProviders({ children }) {
  const tenantId = useTenantId();
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {/* Redux ka store banate waqt Math.random() chalta hai (combineReducers). Next 16 isse
          prerender mein block karta hai, isliye provider Suspense ke andar stream hota hai. */}
      <Suspense fallback={<AppShellFallback />}>
        <ReduxProvider>
          <AuthProvider>
            {tenantId && <CartSync />}
            {tenantId && <WishlistSync />}
            {children}
            <Toaster position="top-center" richColors closeButton />
          </AuthProvider>
        </ReduxProvider>
      </Suspense>
    </ThemeProvider>
  );
}
