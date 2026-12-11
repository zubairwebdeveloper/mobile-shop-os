import {
  PackageCheck,
  ShieldCheck,
  Smartphone,
  Tag,
  TriangleAlert,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Server component: no hooks, no client JS. Every bit of motion below —
// the ambient halo, the card's hover tilt, the shine sweep, the perk
// icon pop — is CSS transitions/animations/transforms only, and all of
// it backs off under `motion-reduce:` so it stays a server component.
//
// The cross-page transition (fading between /login, /register, etc.)
// is intentionally NOT here — that needs route awareness (usePathname),
// which only works in a client component. See AuthPageTransition, meant
// to wrap {children} in the (auth) route group's layout.jsx.
const PERKS = [
  {
    icon: PackageCheck,
    title: "Track every order",
    text: "See status from confirmation to delivery.",
  },
  {
    icon: ShieldCheck,
    title: "Warranty by IMEI",
    text: "Find your warranty details in one place.",
  },
  {
    icon: Smartphone,
    title: "Faster checkout",
    text: "Saved addresses and your wishlist, ready.",
  },
  {
    icon: Tag,
    title: "Member-only deals",
    text: "Early access to drops and price drops you'll actually want.",
  },
];

export function AuthCard({ title, description, children, footer }) {
  return (
    <div className="container-page grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-2 lg:gap-16">
      <aside className="hidden lg:block" aria-label="Why create an account">
        <p className="text-sm font-semibold text-muted-foreground">
          Zubair Mobile
        </p>
        <p className="mt-3 max-w-md text-4xl font-extrabold leading-tight tracking-tight">
          Your phones, orders and warranties in one account.
        </p>
        <ul className="mt-10 space-y-6">
          {PERKS.map(({ icon: Icon, title: t, text }, i) => (
            <li
              key={t}
              style={{ animationDelay: `${150 + i * 90}ms` }}
              className="group/perk flex items-start gap-4 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 motion-reduce:animate-none"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border bg-card shadow-sm transition-all duration-300 ease-out group-hover/perk:-translate-y-0.5 group-hover/perk:-rotate-6 group-hover/perk:scale-110 group-hover/perk:border-primary group-hover/perk:bg-primary group-hover/perk:text-primary-foreground group-hover/perk:shadow-md motion-reduce:transition-none">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="transition-transform duration-300 ease-out group-hover/perk:translate-x-0.5 motion-reduce:transition-none">
                <span className="block font-semibold">{t}</span>
                <span className="block text-sm text-muted-foreground">
                  {text}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </aside>

      <div className="relative mx-auto w-full max-w-md [perspective:1400px] lg:mx-0 lg:ml-auto">
        {/* Ambient halo: runs continuously (infinite), not just on hover —
            a slow-rotating conic gradient plus a slower breathing pulse,
            both reusing Tailwind's built-in spin/pulse keyframes at a
            custom duration so no extra @keyframes are needed. */}
        <div
          aria-hidden
          className="
            pointer-events-none absolute -inset-10 -z-10 rounded-full blur-2xl
            bg-[conic-gradient(from_0deg,color-mix(in_srgb,var(--primary)_22%,transparent),transparent_35%,color-mix(in_srgb,var(--primary)_14%,transparent)_65%,transparent_90%)]
            animate-[spin_16s_linear_infinite]
            opacity-60 motion-reduce:animate-none
          "
        />
        <div
          aria-hidden
          className="
            pointer-events-none absolute -inset-4 -z-10 rounded-[2.5rem]
            bg-primary/10 blur-xl
            animate-[pulse_6s_ease-in-out_infinite]
            motion-reduce:animate-none
          "
        />

        <Card
          className="
            group/card relative overflow-hidden rounded-3xl shadow-xl shadow-black/5
            transition-[transform,box-shadow] duration-500 ease-out [transform-style:preserve-3d]
            animate-in fade-in slide-in-from-bottom-3
            hover:shadow-2xl hover:shadow-primary/10
            hover:[transform:rotateX(2deg)_rotateY(-3deg)_translateY(-4px)]
            motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:transform-none
          "
        >
          {/* Shine sweep: a single diagonal highlight that crosses the card on hover */}
          <span
            aria-hidden
            className="
              pointer-events-none absolute inset-0 z-10 -translate-x-full
              bg-gradient-to-r from-transparent via-white/10 to-transparent
              transition-transform duration-700 ease-out
              group-hover/card:translate-x-full motion-reduce:hidden
            "
          />

          {/* New: small "secured" badge, breathing in sync with the halo.
              Hidden below sm so it never competes with the title on narrow screens. */}
          <span className="absolute right-5 top-5 hidden items-center gap-1 rounded-full border bg-card/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-sm sm:inline-flex">
            <ShieldCheck className="size-3.5 animate-[pulse_6s_ease-in-out_infinite] text-emerald-500 motion-reduce:animate-none" />
            Secured
          </span>

          <CardHeader className="sm:pr-24">
            <CardTitle className="text-2xl font-extrabold tracking-tight">
              {title}
            </CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </CardHeader>
          <CardContent className="mt-5">{children}</CardContent>
          {footer && (
            <CardFooter className="justify-center border-t pt-5 text-sm text-muted-foreground">
              {footer}
            </CardFooter>
          )}
        </Card>
      </div>
    </div>
  );
}

export function NotConfiguredNotice() {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-dashed bg-muted/40 p-4 text-sm text-muted-foreground"
    >
      <TriangleAlert
        className="mt-0.5 size-4 shrink-0 animate-pulse motion-reduce:animate-none"
        aria-hidden
      />
      <p>
        Sign-in is not available yet because Firebase is not configured. Add the{" "}
        <code>NEXT_PUBLIC_FIREBASE_*</code> variables to <code>.env.local</code>
        . You can keep browsing the store as a guest.
      </p>
    </div>
  );
}
