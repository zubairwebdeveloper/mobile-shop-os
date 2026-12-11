"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { FOOTER_NAV } from "@/lib/constants/navigation";
import { enabledMethods, paymentLabel } from "@/lib/payments/methods";
import { useCategories } from "@/providers/catalog-provider";
import { useBase, useSite } from "@/providers/tenant-provider";
import { withBase } from "@/lib/tenant/path-mode";
import { Logo } from "@/components/shared/logo";
import { cn } from "@/lib/utils";

// Link: neeche animated underline (left se right) + tir jo hover par saamne aata hai. Reduced motion mein transform band.
function FooterLink({ href, children, external = false, className }) {
  const base = useBase();
  const Comp = external ? "a" : Link;
  // Andar ke links /shop/<slug> ke andar rehte hain (bina cookie ke bhi /about wagera 404 na dein).
  const props = external
    ? { href, target: "_blank", rel: "noreferrer" }
    : { href: withBase(base, href) };
  return (
    <Comp
      {...props}
      className={cn(
        "group/fl relative inline-flex min-h-9 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none",
        className,
      )}
    >
      <span className="relative py-0.5">
        {children}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-primary transition-transform duration-300 ease-out group-hover/fl:scale-x-100 group-focus-visible/fl:scale-x-100"
        />
      </span>
      <ArrowRight
        aria-hidden="true"
        className="size-3.5 -translate-x-2 text-primary opacity-0 transition-all duration-300 group-hover/fl:translate-x-0 group-hover/fl:opacity-100 group-focus-visible/fl:translate-x-0 group-focus-visible/fl:opacity-100 motion-reduce:translate-x-0"
      />
    </Comp>
  );
}

function CtaButton({ href, children, primary = false, external = true }) {
  const base = useBase();
  const Comp = external ? "a" : Link;
  const props = external
    ? { href, target: "_blank", rel: "noreferrer" }
    : { href: withBase(base, href) };
  return (
    <Comp
      {...props}
      className={cn(
        "group inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold transition-all active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        primary
          ? "bg-primary text-primary-foreground hover:brightness-110"
          : "border hover:border-primary/60 hover:text-primary",
      )}
    >
      {children}
      <ArrowUpRight
        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </Comp>
  );
}

export function Footer() {
  const SITE = useSite();
  const categories = useCategories();
  // Sirf asli data: dead "#" social icons nahi; WhatsApp/payments tab jab shop ne set kiye hon.
  const wa = String(SITE.whatsapp ?? "").replace(/\D/g, "");
  const methods = enabledMethods(SITE.payments);
  const phone = SITE.contact.phone
    ? SITE.contact.phone.replace(/[^\d+]/g, "")
    : "";
  const contact = [
    SITE.contact.phone && {
      icon: Phone,
      text: SITE.contact.phone,
      href: `tel:${phone}`,
    },
    SITE.contact.email && {
      icon: Mail,
      text: SITE.contact.email,
      href: `mailto:${SITE.contact.email}`,
    },
    SITE.contact.address && { icon: MapPin, text: SITE.contact.address },
  ].filter(Boolean);

  // "Shop" column: asli categories (shop ki apni), baqi columns constants se.
  const groups = FOOTER_NAV.map((g) =>
    g.title === "Shop" && categories.length > 0
      ? {
          ...g,
          links: [
            { label: "All products", href: "/shop" },
            ...categories
              .slice(0, 5)
              .map((c) => ({ label: c.name, href: `/categories/${c.slug}` })),
            { label: "Deals", href: "/deals" },
          ],
        }
      : g,
  );

  const toTop = () =>
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  return (
    <footer className="relative mt-20 overflow-hidden border-t bg-card sm:mt-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-primary/10 blur-[100px]"
      />

      {/* Help band */}
      {(wa || phone) && (
        <div className="container-page relative pt-12 sm:pt-14">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border bg-background/60 p-6 backdrop-blur sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="font-heading text-xl font-extrabold tracking-tight sm:text-2xl">
                Not sure which phone to pick?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ask the shop directly. We reply with price and availability.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {wa && (
                <CtaButton primary href={`https://wa.me/${wa}`}>
                  <FaWhatsapp className="size-4" /> Chat on WhatsApp
                </CtaButton>
              )}
              {phone && (
                <CtaButton href={`tel:${phone}`}>Call the shop</CtaButton>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="container-page relative grid gap-10 py-12 sm:py-14 lg:grid-cols-[1.2fr_2fr] lg:gap-16">
        <div className="space-y-5">
          <Logo />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {SITE.description}
          </p>
          {contact.length > 0 && (
            <ul className="space-y-2.5 text-sm">
              {contact.map(({ icon: Icon, text, href }) => (
                <li
                  key={text}
                  className="flex items-start gap-2.5 text-muted-foreground"
                >
                  <Icon
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {href ? (
                    <FooterLink
                      href={href}
                      external
                      className="min-h-0 text-muted-foreground"
                    >
                      {text}
                    </FooterLink>
                  ) : (
                    <span>{text}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="mb-3 font-heading text-sm font-bold">
                {group.title}
              </h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <FooterLink href={link.href}>{link.label}</FooterLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="container-page relative">
        <div className="flex flex-col gap-4 border-t py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </p>
          {methods.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <span>We accept</span>
              {methods.map((m) => (
                <span
                  key={m}
                  className="rounded-full border px-2.5 py-0.5 text-foreground/80"
                >
                  {paymentLabel(m)}
                </span>
              ))}
            </p>
          )}
          <button
            type="button"
            onClick={toTop}
            className="group inline-flex h-10 items-center gap-2 self-start rounded-full border px-4 font-medium transition-colors hover:border-primary/60 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:self-auto"
          >
            Back to top{" "}
            <ArrowUp
              className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </footer>
  );
}
