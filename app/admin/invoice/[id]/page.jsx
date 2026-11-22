import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/print-button";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { currentSite } from "@/lib/tenant/current-site";
import { formatDate, formatPrice, formatStorage } from "@/lib/utils/format";
import { getOrderForInvoice } from "@/services/server/shop-data";

export const metadata = { title: "Invoice" };

async function Invoice({ params }) {
  await requireAdminPage("orders.view"); // invoice panel layout ke bahar hai, isliye khud guard
  const { id } = await params;
  const SITE = await currentSite();
  const o = await getOrderForInvoice(decodeURIComponent(id));
  if (!o) notFound();
  const t = o.totals;
  const imeisFor = (productId) => o.deviceAssignments.filter((a) => a.productId === productId).map((a) => a.imei);

  return (
    <div className="mx-auto max-w-3xl p-6 print:p-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link href="/admin/orders" className="text-sm font-semibold text-primary hover:underline">Back to orders</Link>
        <PrintButton />
      </div>

      <article className="rounded-2xl border bg-card p-8 print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
          <div>
            <h1 className="font-heading text-2xl font-extrabold">{SITE.name}</h1>
            <p className="text-sm text-muted-foreground">Invoice / Cash memo</p>
          </div>
          <div className="text-right text-sm">
            <p className="font-bold">{o.invoiceNumber}</p>
            <p className="text-muted-foreground">{formatDate(o.createdAt)}</p>
            <p className="text-muted-foreground">Payment: {o.paymentMethod} · {o.paymentStatus}</p>
          </div>
        </header>

        <section className="grid gap-4 border-b py-6 text-sm sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Billed to</h2>
            <p className="mt-1 font-semibold">{o.customer?.name}</p>
            <p>{o.customer?.phone}</p>
            <p>{o.customer?.email}</p>
          </div>
          <div>
            <h2 className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Deliver to</h2>
            <p className="mt-1">{o.address?.line}</p>
            <p>{o.address?.city}, {o.address?.province} {o.address?.postalCode}</p>
          </div>
        </section>

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground uppercase">
              <th className="py-2 font-semibold">Item</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Unit price</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.key} className="border-b align-top">
                <td className="py-3">
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[i.colorName, i.ram ? `${i.ram}GB RAM` : null, i.storage ? formatStorage(i.storage) : null].filter(Boolean).join(" / ")}
                  </p>
                  {imeisFor(i.productId).map((m) => (
                    <p key={m} className="font-mono text-xs">IMEI {m}</p>
                  ))}
                </td>
                <td className="py-3 text-right">{i.qty}</td>
                <td className="py-3 text-right">{formatPrice(i.unitPrice)}</td>
                <td className="py-3 text-right font-semibold">{formatPrice(i.unitPrice * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-6 ml-auto max-w-xs space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatPrice(t.subtotal)}</dd></div>
          {t.discount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Discount{o.couponCode ? ` (${o.couponCode})` : ""}</dt><dd>- {formatPrice(t.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>{t.shipping === 0 ? "Free" : formatPrice(t.shipping)}</dd></div>
          <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd>{formatPrice(t.total)}</dd></div>
        </dl>

        <footer className="mt-10 border-t pt-4 text-xs text-muted-foreground">
          Warranty applies per IMEI from the date of sale (12 months unless stated otherwise). Keep this invoice for warranty claims.
        </footer>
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
