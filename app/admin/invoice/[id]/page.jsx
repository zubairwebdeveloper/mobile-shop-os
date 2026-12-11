import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/admin/print-button";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { currentSite } from "@/lib/tenant/current-site";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";
import { getOrderForInvoice } from "@/services/server/shop-data";

export const metadata = { title: "Invoice" };

const PAID_TONE =
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 print:bg-transparent print:text-black print:border print:border-black/30";
const OTHER_TONE =
  "bg-amber-500/15 text-amber-700 dark:text-amber-300 print:bg-transparent print:text-black print:border print:border-black/30";

function Label({ children }) {
  return (
    <h2 className="text-xs font-semibold text-muted-foreground">{children}</h2>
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-5 flex items-center justify-between gap-3 print:hidden">
        <Link
          href="/admin/orders"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to orders
        </Link>
        <PrintButton />
      </div>

      <article className="overflow-hidden rounded-3xl border bg-card shadow-sm print:rounded-none print:border-0 print:shadow-none [print-color-adjust:exact]">
        <div className="h-1.5 bg-foreground print:h-1" aria-hidden />

        <div className="p-5 sm:p-8 print:p-0 print:pt-4">
          <header className="flex flex-wrap items-start justify-between gap-5 pb-7">
            <div>
              <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
                {SITE.name}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Invoice / Cash memo
              </p>
            </div>
            <div className="text-sm sm:text-right">
              <p className="text-xl font-extrabold tabular-nums sm:text-2xl">
                {o.invoiceNumber}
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
              <Label>Billed to</Label>
              <p className="pt-1 font-semibold">{o.customer?.name}</p>
              <p>{o.customer?.phone}</p>
              <p className="break-all">{o.customer?.email}</p>
            </div>
            <div className="space-y-0.5">
              <Label>Deliver to</Label>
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
                {(o.items ?? []).map((i) => (
                  <tr
                    key={i.key}
                    className="break-inside-avoid border-b align-top"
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
                        <p key={m} className="mt-1 font-mono text-xs">
                          IMEI {m}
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

          <dl className="mt-6 ml-auto max-w-xs space-y-2 break-inside-avoid text-sm">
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
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="tabular-nums">
                {t.shipping === 0 ? "Free" : formatPrice(t.shipping)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t-2 border-foreground/80 pt-3 text-lg font-extrabold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatPrice(t.total)}</dd>
            </div>
          </dl>

          <footer className="mt-10 break-inside-avoid rounded-xl bg-muted/50 p-4 text-xs leading-relaxed text-muted-foreground print:rounded-none print:bg-transparent print:px-0">
            Warranty applies per IMEI from the date of sale (12 months unless
            stated otherwise). Keep this invoice for warranty claims.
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
