import { Headset, ShieldCheck, Truck, Wrench, Wallet, Sparkles } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";

// Shop-wide wade (general). Shop-specific numbers (hours, charges) yahan nahi likhte.
const ITEMS = [
  { icon: ShieldCheck, title: "Verified devices", text: "Checked before they ship." },
  { icon: Wallet, title: "Flexible payment", text: "Cash on delivery, bank or wallet." },
  { icon: Truck, title: "Tracked delivery", text: "Follow your order any time." },
  { icon: Wrench, title: "Warranty and repair", text: "Support after you buy." },
  { icon: Headset, title: "Real support", text: "Call or WhatsApp the shop." },
  { icon: Sparkles, title: "Easy shopping", text: "Compare, save and reorder." },
];

export function TrustBar() {
  return (
    <section aria-labelledby="trust-heading" className="container-page mt-16 sm:mt-20">
      <Reveal>
        <h2 id="trust-heading" className="mb-6 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Why shop with us
        </h2>
      </Reveal>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {ITEMS.map(({ icon: Icon, title, text }, i) => (
          <li key={title}>
            <Reveal delay={(i % 3) * 0.06} y={12} className="h-full">
              <div className="group h-full rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-3 font-heading text-[15px] font-bold">{title}</h3>
                <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{text}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
