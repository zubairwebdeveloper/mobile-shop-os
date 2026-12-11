"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Loader2, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SelectField, TextField } from "@/components/admin/form-fields";
import { adjustStockAction } from "@/app/admin/shop-actions";
import { stockAdjustSchema } from "@/lib/validations/shop";
import { formatDate, formatPrice } from "@/lib/utils/format";

const TYPE_LABEL = {
  sale: "Sale",
  purchase: "Purchase",
  adjustment: "Adjustment",
  cancel_restock: "Cancel restock",
};
const LOW = 5;

export function InventoryClient({ inventory, movements, editable }) {
  const router = useRouter();
  const [typeFilter, setTypeFilter] = useState("all");
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(stockAdjustSchema),
    defaultValues: { productId: "", newStock: Number.NaN, reason: "" },
  });

  // Form bharte waqt hi dikhao: abhi kitna hai aur save karne par kitna badlega.
  const [productId, newStock] = useWatch({
    control,
    name: ["productId", "newStock"],
  });
  const selected = inventory.find((p) => p.id === productId);
  const diff =
    selected && typeof newStock === "number" && !Number.isNaN(newStock)
      ? newStock - selected.stock
      : null;

  async function onSubmit(values) {
    try {
      const res = await adjustStockAction(values);
      if (!res?.ok)
        return toast.error(res?.error ?? "Could not adjust stock. Try again.");
      toast.success("Stock adjusted.");
      reset();
      router.refresh();
    } catch {
      toast.error(
        "Could not adjust stock. Check your connection and try again.",
      );
    }
  }

  // Sab se kam stock sab se upar.
  const low = useMemo(
    () =>
      inventory.filter((i) => i.stock <= LOW).sort((a, b) => a.stock - b.stock),
    [inventory],
  );
  const totalUnits = useMemo(
    () => inventory.reduce((s, i) => s + (Number(i.stock) || 0), 0),
    [inventory],
  );
  const totalValue = useMemo(
    () =>
      inventory.reduce(
        (s, i) => s + (Number(i.stock) || 0) * (Number(i.avgCost) || 0),
        0,
      ),
    [inventory],
  );
  const shown =
    typeFilter === "all"
      ? movements
      : movements.filter((m) => m.type === typeFilter);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Low-stock alerts</CardTitle>
            <CardDescription>
              Products with {LOW} or fewer units, lowest first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {low.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <PackageCheck
                  aria-hidden="true"
                  className="size-4 text-accent"
                />{" "}
                Everything is well stocked.
              </p>
            ) : (
              <ul className="divide-y text-sm">
                {low.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-semibold">
                      {p.stock === 0 && (
                        <AlertTriangle
                          aria-hidden="true"
                          className="size-4 shrink-0 text-destructive"
                        />
                      )}
                      <span className="truncate">{p.name}</span>
                    </span>
                    <Badge
                      variant={p.stock === 0 ? "outline" : "secondary"}
                      className={
                        p.stock === 0
                          ? "border-destructive/40 text-destructive"
                          : ""
                      }
                    >
                      {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {editable && (
          <Card className="h-fit xl:sticky xl:top-20">
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <CardHeader>
                <CardTitle className="text-base">Adjust stock</CardTitle>
                <CardDescription>
                  Set the counted quantity. A reason is recorded in the history.
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-4">
                <FieldGroup>
                  <SelectField
                    control={control}
                    name="productId"
                    label="Product"
                    options={inventory.map((p) => ({
                      value: p.id,
                      label: `${p.name} (${p.stock})`,
                    }))}
                    disabled={isSubmitting}
                  />
                  <TextField
                    control={control}
                    name="newStock"
                    label="New stock count"
                    numeric
                    disabled={isSubmitting}
                  />
                  {selected && (
                    <p
                      aria-live="polite"
                      className="rounded-lg bg-muted px-3 py-2 text-sm"
                    >
                      Now{" "}
                      <span className="font-semibold">{selected.stock}</span>
                      {diff !== null && (
                        <>
                          {" "}
                          → <span className="font-semibold">
                            {newStock}
                          </span>{" "}
                          <span
                            className={
                              diff === 0
                                ? "text-muted-foreground"
                                : diff < 0
                                  ? "font-semibold text-destructive"
                                  : "font-semibold text-accent"
                            }
                          >
                            ({diff > 0 ? `+${diff}` : diff})
                          </span>
                        </>
                      )}
                    </p>
                  )}
                  <TextField
                    control={control}
                    name="reason"
                    label="Reason"
                    placeholder="e.g. Stock count, damaged unit"
                    disabled={isSubmitting}
                  />
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && (
                      <Loader2 className="size-4 animate-spin" />
                    )}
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
            {totalUnits} units in stock. Inventory value:{" "}
            {formatPrice(totalValue)} at average cost.
          </CardDescription>
          <div
            className="flex flex-wrap gap-2 pt-2"
            role="group"
            aria-label="Filter by movement type"
          >
            {[["all", "All"], ...Object.entries(TYPE_LABEL)].map(
              ([key, text]) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={typeFilter === key ? "default" : "outline"}
                  aria-pressed={typeFilter === key}
                  onClick={() => setTypeFilter(key)}
                >
                  {text}
                </Button>
              ),
            )}
          </div>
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
              {shown.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    {movements.length === 0
                      ? "No stock movements yet. Sales, purchases and adjustments will appear here."
                      : "No movements of this type."}
                  </TableCell>
                </TableRow>
              )}
              {shown.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="whitespace-nowrap">
                    {m.createdAt ? formatDate(m.createdAt) : ""}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {m.productName}
                  </TableCell>
                  <TableCell>{TYPE_LABEL[m.type] ?? m.type}</TableCell>
                  <TableCell
                    className={`text-right font-semibold ${m.delta < 0 ? "text-destructive" : m.delta > 0 ? "text-accent" : "text-muted-foreground"}`}
                  >
                    {m.delta > 0 ? `+${m.delta}` : m.delta}
                  </TableCell>
                  <TableCell className="text-right">{m.balanceAfter}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {[m.ref, m.reason].filter(Boolean).join(" · ")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
