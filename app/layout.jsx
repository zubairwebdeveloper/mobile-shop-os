import { themeCss } from "@/lib/theme/presets";
import { Inter, Manrope, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/providers/app-providers";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShellFallback } from "@/components/layout/app-shell-fallback";
import { TenantProvider } from "@/providers/tenant-provider";
import { currentContext } from "@/lib/tenant/context";
import { currentSite } from "@/lib/tenant/current-site";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

// Metadata host ke hisab se (tenant branding). Default/legacy mode mein SITE jaisi hi rehti hai.
export async function generateMetadata() {
  const SITE = await currentSite();
  return {
    metadataBase: new URL(SITE.url),
    title: {
      default: `${SITE.name} | ${SITE.tagline}`,
      template: `%s | ${SITE.name}`,
    },
    description: SITE.description,
    applicationName: SITE.name,
    openGraph: {
      title: SITE.name,
      description: SITE.description,
      siteName: SITE.name,
      type: "website",
    },
  };
}

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F6FA" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1220" },
  ],
};

// Host se tenant resolve hota hai: shop, platform (SaaS landing/signup) ya "koi shop nahi".
async function TenantBoundary({ children }) {
  const [ctx, site] = await Promise.all([currentContext(), currentSite()]);
  if (ctx.kind === "none" && ctx.pathMode) notFound(); // /shop/<galat-slug> => asli 404
  if (ctx.kind === "none") {
    return (
      <Notice
        title="No shop here"
        text="This address is not connected to a shop. Check the link or contact the shop owner."
      />
    );
  }
  if (ctx.kind === "tenant" && ctx.tenant.status === "suspended") {
    return (
      <Notice
        title="Temporarily unavailable"
        text="This shop is currently unavailable. Please check back soon."
      />
    );
  }
  return (
    <>
      <ThemeStyle id={site.theme} />
      <TenantProvider
        tenantId={ctx.kind === "tenant" ? ctx.tenant.id : null}
        site={site}
      >
        <AppProviders>{children}</AppProviders>
      </TenantProvider>
    </>
  );
}

function ThemeStyle({ id }) {
  const css = themeCss(id);
  return css ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null;
}

function Notice({ title, text }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-md space-y-2">
        <h1 className="font-heading text-2xl font-extrabold">{title}</h1>
        <p className="text-muted-foreground">{text}</p>
      </div>
    </main>
  );
}

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(manrope.variable, inter.variable, spaceGrotesk.variable)}
    >
      <body className="min-h-dvh ">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Suspense fallback={<AppShellFallback />}>
            <TenantBoundary>{children}</TenantBoundary>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
