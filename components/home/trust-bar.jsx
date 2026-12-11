import {
  Headset,
  ShieldCheck,
  Truck,
  Wrench,
  Wallet,
  Sparkles,
} from "lucide-react";
import { Reveal } from "@/components/animations/reveal";

// Shop-wide wade (general). Shop-specific numbers (hours, charges) yahan nahi likhte.
const ITEMS = [
  {
    icon: ShieldCheck,
    title: "Verified devices",
    text: "Checked before they ship.",
  },
  {
    icon: Wallet,
    title: "Flexible payment",
    text: "Cash on delivery, bank or wallet.",
  },
  {
    icon: Truck,
    title: "Tracked delivery",
    text: "Follow your order any time.",
  },
  {
    icon: Wrench,
    title: "Warranty and repair",
    text: "Support after you buy.",
  },
  { icon: Headset, title: "Real support", text: "Call or WhatsApp the shop." },
  {
    icon: Sparkles,
    title: "Easy shopping",
    text: "Compare, save and reorder.",
  },
];

export function TrustBar() {
  return (
    <section
      aria-labelledby="trust-heading"
      className="container-page mt-16 sm:mt-20"
    >
      <Reveal>
        <div className="mb-8 max-w-xl">
          <p className="text-sm font-semibold text-primary">Our promise</p>
          <h2
            id="trust-heading"
            className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl"
          >
            Why shop with us
          </h2>
        </div>
      </Reveal>

      <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {ITEMS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex">
            <Reveal delay={(i % 3) * 0.06} y={12} className="w-full">
              <div className="group relative h-full overflow-hidden rounded-3xl border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-6">
                {/* soft corner glow, appears on hover */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-primary/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                />
                <span className="relative grid size-11 place-items-center rounded-2xl border bg-background text-primary transition-colors duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon
                    className="size-5 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    aria-hidden
                  />
                </span>
                <h3 className="relative mt-4 font-heading text-base font-bold">
                  {title}
                </h3>
                <p className="relative mt-1 text-sm leading-snug text-muted-foreground">
                  {text}
                </p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
