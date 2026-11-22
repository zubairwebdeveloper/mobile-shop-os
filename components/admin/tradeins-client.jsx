"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { tradeInOfferAction, tradeInStatusAction } from "@/app/admin/support-actions";
import { TRADEIN_LABELS, canTradeInTransition } from "@/lib/shop/tradein-status";
import { formatDate, formatPrice } from "@/lib/utils/format";

function Row({ t, editable }) {
  const router = useRouter();
  const [offer, setOffer] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(fn, input, ok) {
    setBusy(true);
    const res = await fn(input);
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(ok);
    setOffer("");
    setNote("");
    router.refresh();
  }

  const can = (to) => canTradeInTransition(t.statusKey, to, "staff");
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          {t.brand} {t.model}{t.storage ? ` ${t.storage}GB` : ""}
          <Badge variant="secondary">{TRADEIN_LABELS[t.statusKey] ?? t.statusKey}</Badge>
        </CardTitle>
        <p className="text-xs text-muted-foreground">{t.reference} · {t.createdAt ? formatDate(t.createdAt) : ""} · {t.phone}</p>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>Condition: <span className="font-semibold capitalize">{t.condition.replace("_", " ")}</span> · Box: {t.hasBox ? "Yes" : "No"}{t.imei && ` · IMEI ${t.imei}`}</p>
        {t.expectedPrice != null && <p>Customer expects {formatPrice(t.expectedPrice)}</p>}
        {t.notes && <p className="text-muted-foreground">{t.notes}</p>}
        {t.offer != null && <p>Current offer: <span className="font-bold">{formatPrice(t.offer)}</span></p>}
        {editable && (
          <div className="flex flex-wrap items-end gap-2 border-t pt-3">
            {can("offered") && (
              <>
                <div>
                  <label htmlFor={`of-${t.id}`} className="text-xs font-semibold">Offer (Rs.)</label>
                  <Input id={`of-${t.id}`} inputMode="numeric" className="w-32" value={offer} onChange={(e) => setOffer(e.target.value.replace(/\D/g, ""))} disabled={busy} />
                </div>
                <div>
                  <label htmlFor={`nt-${t.id}`} className="text-xs font-semibold">Note</label>
                  <Input id={`nt-${t.id}`} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} disabled={busy} />
                </div>
                <Button type="button" size="sm" disabled={busy || !offer} onClick={() => run(tradeInOfferAction, { tradeInId: t.id, offer: Number(offer), note }, "Offer sent.")}>Send offer</Button>
              </>
            )}
            {["rejected", "completed", "cancelled"].filter(can).map((to) => (
              <Button key={to} type="button" size="sm" variant="outline" disabled={busy} onClick={() => run(tradeInStatusAction, { tradeInId: t.id, status: to, note }, `Marked ${TRADEIN_LABELS[to]}.`)}>
                {TRADEIN_LABELS[to]}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function TradeInsAdminClient({ items, editable }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No trade-in requests yet.</p>;
  return <ul className="space-y-4">{items.map((t) => <li key={t.id}><Row t={t} editable={editable} /></li>)}</ul>;
}
