import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  ShieldCheck,
  User,
  Truck,
} from "lucide-react";
import { PrintButton } from "@/components/admin/print-button";
import { CopyChip } from "@/components/admin/copy-chip";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { currentSite } from "@/lib/tenant/current-site";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";
import { getOrderForInvoice } from "@/services/server/shop-data";

export const metadata = { title: "Invoice" };

const PAID_TONE =
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 print:bg-transparent print:text-black print:border print:border-black/30";
const OTHER_TONE =
  "bg-amber-500/15 text-amber-700 dark:text-amber-300 print:bg-transparent print:text-black print:border print:border-black/30";

function Label({ icon: Icon, children }) {
  return (
    <h2 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
      {Icon && <Icon className="size-3.5" aria-hidden="true" />}
      {children}
    </h2>
  );
}

async function Invoice({ params }) {
  await requireAdminPage("orders.view"); // invoice panel layout ke bahar hai, isliye khud guard
  const { id } = await params;
  const SITE = await currentSite();
  const o = await getOrderForInvoice(decodeURIComponent(id));
  if (!o) notFound();
  const t = o.totals;
  const assignments = o.deviceAssignments ?? [];
  const imeisFor = (productId) =>
    assignments.filter((a) => a.productId === productId).map((a) => a.imei);
  const isPaid = String(o.paymentStatus ?? "").toLowerCase() === "paid";
  const items = o.items ?? [];
  const units = items.reduce((n, i) => n + (Number(i.qty) || 0), 0);
  const c = SITE.contact ?? {};
  const shopLine = [c.phone, c.email].filter(Boolean).join("  |  ");

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-5 flex items-center justify-between gap-3 print:hidden">
        <Link
          href="/admin/orders"
          className="group/b inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft
            className="size-4 transition-transform duration-300 group-hover/b:-translate-x-1"
            aria-hidden
          />
          <span className="relative">
            Back to orders
            <span
              aria-hidden
              className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/b:scale-x-100"
            />
          </span>
        </Link>
        <PrintButton />
      </div>

      <article className="relative overflow-hidden rounded-3xl border bg-card shadow-sm print:rounded-none print:border-0 print:shadow-none [print-color-adjust:exact]">
        <div
          className="h-1.5 bg-gradient-to-r from-foreground via-primary to-foreground print:h-1 print:bg-foreground"
          aria-hidden
        />

        {/* Screen par halka watermark-stamp: PAID. Print mein seedha border wala stamp */}
        {isPaid && (
          <span
            aria-hidden
            className="pointer-events-none absolute right-6 top-28 hidden -rotate-12 rounded-lg border-4 border-emerald-500/30 px-4 py-1 font-heading text-4xl font-extrabold tracking-widest text-emerald-500/30 sm:block print:border-black/20 print:text-black/20"
          >
            PAID
          </span>
        )}

        <div className="relative p-5 sm:p-8 print:p-0 print:pt-4">
          <header className="flex flex-wrap items-start justify-between gap-5 pb-7">
            <div className="flex items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary print:hidden">
                <ReceiptText className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {SITE.name}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Invoice / Cash memo
                </p>
                {c.address && (
                  <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                    {c.address}
                  </p>
                )}
                {shopLine && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {shopLine}
                  </p>
                )}
              </div>
            </div>
            <div className="text-sm sm:text-right">
              <p className="flex items-center gap-1 text-xl font-extrabold tabular-nums sm:justify-end sm:text-2xl">
                {o.invoiceNumber}
                <CopyChip value={o.invoiceNumber} label="Copy no." />
              </p>
              <p className="mt-1 text-muted-foreground">
                {formatDate(o.createdAt)}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-2 sm:justify-end">
                <span className="text-muted-foreground">{o.paymentMethod}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isPaid ? PAID_TONE : OTHER_TONE}`}
                >
                  {o.paymentStatus}
                </span>
              </p>
            </div>
          </header>

          <section className="grid gap-6 border-y py-6 text-sm sm:grid-cols-2">
            <div className="space-y-0.5">
              <Label icon={User}>Billed to</Label>
              <p className="pt-1 font-semibold">{o.customer?.name}</p>
              <p className="flex items-center gap-1.5">
                {o.customer?.phone && (
                  <Phone
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                {o.customer?.phone}
                <CopyChip value={o.customer?.phone} label="Copy" />
              </p>
              <p className="flex items-center gap-1.5 break-all">
                {o.customer?.email && (
                  <Mail
                    className="size-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                {o.customer?.email}
              </p>
            </div>
            <div className="space-y-0.5">
              <Label icon={MapPin}>Deliver to</Label>
              <p className="pt-1">{o.address?.line}</p>
              <p>
                {[o.address?.city, o.address?.province]
                  .filter(Boolean)
                  .join(", ")}{" "}
                {o.address?.postalCode}
              </p>
            </div>
          </section>

          {/* Narrow screens scroll inside this box, the page never overflows */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="border-b-2 border-foreground/80 text-left text-xs text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Item
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-semibold"
                  >
                    Qty
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-semibold"
                  >
                    Unit price
                  </th>
                  <th
                    scope="col"
                    className="py-2 pl-3 text-right font-semibold"
                  >
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr
                    key={i.key}
                    className="break-inside-avoid border-b align-top transition-colors hover:bg-muted/30 print:hover:bg-transparent"
                  >
                    <td className="py-4 pr-3">
                      <p className="font-semibold">{i.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          i.colorName,
                          i.ram ? `${i.ram}GB RAM` : null,
                          i.storage ? formatStorage(i.storage) : null,
                        ]
                          .filter(Boolean)
                          .join(" / ")}
                      </p>
                      {imeisFor(i.productId).map((m) => (
                        <p
                          key={m}
                          className="mt-1 flex items-center gap-1 font-mono text-xs"
                        >
                          IMEI {m}
                          <CopyChip value={m} label="Copy" />
                        </p>
                      ))}
                    </td>
                    <td className="px-3 py-4 text-right tabular-nums">
                      {i.qty}
                    </td>
                    <td className="px-3 py-4 text-right tabular-nums">
                      {formatPrice(i.unitPrice)}
                    </td>
                    <td className="py-4 pl-3 text-right font-semibold tabular-nums">
                      {formatPrice(i.unitPrice * i.qty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
            <p className="text-xs text-muted-foreground">
              {items.length} item{items.length === 1 ? "" : "s"}, {units} unit
              {units === 1 ? "" : "s"}
            </p>
            <dl className="ml-auto w-full max-w-xs space-y-2 break-inside-avoid text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(t.subtotal)}</dd>
              </div>
              {t.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">
                    Discount{o.couponCode ? ` (${o.couponCode})` : ""}
                  </dt>
                  <dd className="tabular-nums">- {formatPrice(t.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="flex items-center gap-1 text-muted-foreground">
                  <Truck className="size-3.5 print:hidden" aria-hidden="true" />{" "}
                  Delivery
                </dt>
                <dd className="tabular-nums">
                  {t.shipping === 0 ? "Free" : formatPrice(t.shipping)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between rounded-lg border-t-2 border-foreground/80 bg-muted/40 px-3 pb-2 pt-3 text-lg font-extrabold print:rounded-none print:bg-transparent print:px-0">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(t.total)}</dd>
              </div>
            </dl>
          </div>

          <footer className="mt-10 break-inside-avoid space-y-3 rounded-xl bg-muted/50 p-4 text-xs leading-relaxed text-muted-foreground print:rounded-none print:bg-transparent print:px-0">
            <p className="flex items-start gap-2">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary print:hidden"
                aria-hidden="true"
              />
              <span>
                Warranty applies per IMEI from the date of sale (12 months
                unless stated otherwise). Keep this invoice for warranty claims.
              </span>
            </p>
            <p className="font-semibold text-foreground">
              Thank you for shopping with {SITE.name}.
            </p>
          </footer>
        </div>
      </article>
    </div>
  );
}

export default function InvoicePage({ params }) {
  return (
    <Suspense fallback={<div className="p-6" aria-busy="true" />}>
      <Invoice params={params} />
    </Suspense>
  );
}
