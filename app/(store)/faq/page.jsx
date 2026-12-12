import Link from "next/link";
import {
  ArrowRight,
  Headphones,
  HelpCircle,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { FaqList } from "@/components/faq/faq-list";
import { Reveal } from "@/components/animations/reveal";
import { Tilt3D } from "@/components/saas/tilt-3d";
import { buttonVariants } from "@/components/ui/button";
import { currentSite } from "@/lib/tenant/current-site";
import { withBase } from "@/lib/tenant/path-mode";
import { cn } from "@/lib/utils";
import { getSiteFaqs } from "@/services/server/content";

export const metadata = {
  title: "FAQ",
  description: "Answers about warranty, delivery, returns and support.",
};

const sweep =
  "group/cta relative overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg active:scale-95";

export default async function FaqPage() {
  const SITE = await currentSite();
  const to = (p) => withBase(SITE.base, p);
  const result = await getSiteFaqs();
  const faqs = Array.isArray(result) ? result : [];
  const c = SITE.contact ?? {};
  const tel = c.phone ? String(c.phone).replace(/[^\d+]/g, "") : "";

  const help = [
    {
      icon: MessageCircle,
      title: "Send a message",
      text: "Write to us and get an answer from the shop.",
      href: to("/contact"),
      cta: "Contact us",
    },
    {
      icon: Sparkles,
      title: "Ask the AI advisor",
      text: "Phone and budget questions, answered any time.",
      href: to("/ai"),
      cta: "Open the advisor",
    },
    c.phone && {
      icon: Headphones,
      title: "Call the shop",
      text: String(c.phone),
      href: `tel:${tel}`,
      cta: "Call now",
      plain: true,
    },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title="Frequently asked questions"
        description="Quick answers to the things customers ask most."
        crumbs={[{ label: "FAQ" }]}
      />
      <div className="container-page max-w-3xl space-y-12 py-10">
        {faqs.length === 0 ? (
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-dashed bg-card p-8 text-center">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/10 blur-3xl"
              />
              <span className="relative mx-auto mb-3 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                <HelpCircle className="size-5" aria-hidden="true" />
              </span>
              <p className="relative font-semibold">
                No FAQs have been published yet
              </p>
              <p className="relative mt-1 text-sm text-muted-foreground">
                Please contact the shop directly and we will help.
              </p>
              <Link
                href={to("/contact")}
                className={cn(
                  buttonVariants({ className: "relative mt-5" }),
                  sweep,
                )}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/cta:scale-x-100"
                />
                <span className="relative flex items-center gap-2">
                  Contact us{" "}
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1.5" />
                </span>
              </Link>
            </div>
          </Reveal>
        ) : (
          <FaqList faqs={faqs} />
        )}

        <section aria-labelledby="faq-help">
          <Reveal>
            <h2
              id="faq-help"
              className="text-2xl font-extrabold tracking-tight"
            >
              Still need help?
            </h2>
            <p className="mt-1 text-muted-foreground">
              Pick whichever is quickest for you.
            </p>
          </Reveal>
          <ul
            className={cn(
              "mt-6 grid gap-4",
              help.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
            )}
          >
            {help.map(({ icon: Icon, title, text, href, cta }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.07} y={16} className="h-full">
                  <Tilt3D className="rounded-2xl" max={5}>
                    <Link
                      href={href}
                      className="group/h block h-full rounded-2xl border bg-card p-5 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span
                        className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary transition-transform duration-300 group-hover/h:-rotate-6 group-hover/h:scale-110"
                        style={{ transform: "translateZ(22px)" }}
                      >
                        <Icon className="size-5" />
                      </span>
                      <h3 className="font-bold">{title}</h3>
                      <p className="mt-1 break-words text-sm leading-6 text-muted-foreground">
                        {text}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                        <span className="relative">
                          {cta}
                          <span
                            aria-hidden
                            className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/h:scale-x-100"
                          />
                        </span>
                        <ArrowRight
                          className="size-4 transition-transform duration-300 group-hover/h:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  </Tilt3D>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
