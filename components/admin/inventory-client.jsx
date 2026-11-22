"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SelectField, TextField } from "@/components/admin/form-fields";
import { adjustStockAction } from "@/app/admin/shop-actions";
import { stockAdjustSchema } from "@/lib/validations/shop";
import { formatDate, formatPrice } from "@/lib/utils/format";

const TYPE_LABEL = { sale: "Sale", purchase: "Purchase", adjustment: "Adjustment", cancel_restock: "Cancel restock" };
const LOW = 5;

export function InventoryClient({ inventory, movements, editable }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(stockAdjustSchema), defaultValues: { productId: "", newStock: Number.NaN, reason: "" } });

  async function onSubmit(values) {
    const res = await adjustStockAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Stock adjusted.");
    reset();
    router.refresh();
  }

  const low = inventory.filter((i) => i.stock <= LOW);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Low-stock alerts</CardTitle>
            <CardDescription>Products with {LOW} or fewer units.</CardDescription>
          </CardHeader>
          <CardContent>
            {low.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everything is well stocked.</p>
            ) : (
              <ul className="divide-y text-sm">
                {low.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-2.5">
                    <span className="font-semibold">{p.name}</span>
                    <Badge variant={p.stock === 0 ? "outline" : "secondary"}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {editable && (
          <Card className="h-fit">
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <CardHeader>
                <CardTitle className="text-base">Adjust stock</CardTitle>
                <CardDescription>Set the counted quantity. A reason is recorded in the history.</CardDescription>
              </CardHeader>
              <CardContent className="mt-4">
                <FieldGroup>
                  <SelectField control={control} name="productId" label="Product" options={inventory.map((p) => ({ value: p.id, label: `${p.name} (${p.stock})` }))} disabled={isSubmitting} />
                  <TextField control={control} name="newStock" label="New stock count" numeric disabled={isSubmitting} />
                  <TextField control={control} name="reason" label="Reason" placeholder="e.g. Stock count, damaged unit" disabled={isSubmitting} />
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Save adjustment
                  </Button>
                </FieldGroup>
              </CardContent>
            </form>
          </Card>
        )}
      </div>

      <Card className="py-2">
        <CardHeader>
          <CardTitle className="text-base">Stock history</CardTitle>
          <CardDescription>
            Inventory value: {formatPrice(inventory.reduce((s, i) => s + i.stock * i.avgCost, 0))} at average cost.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto px-2">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Change</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">No stock movements yet.</TableCell>
                </TableRow>
              )}
              {movements.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>{m.createdAt ? formatDate(m.createdAt) : ""}</TableCell>
                  <TableCell className="font-semibold">{m.productName}</TableCell>
                  <TableCell>{TYPE_LABEL[m.type] ?? m.type}</TableCell>
                  <TableCell className={`text-right font-semibold ${m.delta < 0 ? "text-destructive" : "text-accent"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</TableCell>
                  <TableCell className="text-right">{m.balanceAfter}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{[m.ref, m.reason].filter(Boolean).join(" · ")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
