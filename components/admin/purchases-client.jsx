"use client";

import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SelectField, TextField } from "@/components/admin/form-fields";
import { createPurchaseAction } from "@/app/admin/shop-actions";
import { parseImeiLines } from "@/lib/shop/imei";
import { purchaseSchema } from "@/lib/validations/shop";
import { formatDate, formatPrice } from "@/lib/utils/format";

const emptyItem = { productId: "", qty: 1, unitCost: Number.NaN, imeisText: "" };

export function PurchasesClient({ purchases, suppliers, products, editable }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { supplierId: "", reference: "", items: [emptyItem] } });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  async function onSubmit(values) {
    // Form ka imeisText -> imeis array, phir wahi zod schema jo server par bhi chalta hai.
    const payload = {
      supplierId: values.supplierId,
      reference: values.reference,
      items: values.items.map((i) => ({
        productId: i.productId,
        qty: i.qty,
        unitCost: i.unitCost,
        imeis: parseImeiLines(i.imeisText),
      })),
    };
    const check = purchaseSchema.safeParse(payload);
    if (!check.success) return toast.error(check.error.issues[0].message);
    const res = await createPurchaseAction(check.data);
    if (!res.ok) return toast.error(res.error);
    toast.success(`Purchase ${res.data?.reference ?? ""} received. Stock updated.`);
    reset({ supplierId: "", reference: "", items: [emptyItem] });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {editable && (
        <Card>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <CardHeader>
              <CardTitle className="text-base">Record purchase</CardTitle>
              <CardDescription>Receiving a purchase adds stock, updates average cost and registers any IMEIs.</CardDescription>
            </CardHeader>
            <CardContent className="mt-4">
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    control={control}
                    name="supplierId"
                    label="Supplier"
                    placeholder={suppliers.length ? "Choose supplier" : "Add a supplier first"}
                    options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
                    disabled={isSubmitting}
                  />
                  <TextField control={control} name="reference" label="Invoice / reference (optional)" disabled={isSubmitting} />
                </div>

                {fields.map((f, idx) => (
                  <fieldset key={f.id} className="space-y-3 rounded-xl border p-4">
                    <legend className="px-1 text-xs font-semibold text-muted-foreground">Item {idx + 1}</legend>
                    <SelectField
                      control={control}
                      name={`items.${idx}.productId`}
                      label="Product"
                      options={products.map((p) => ({ value: p.id, label: p.name }))}
                      disabled={isSubmitting}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField control={control} name={`items.${idx}.qty`} label="Quantity" numeric disabled={isSubmitting} />
                      <TextField control={control} name={`items.${idx}.unitCost`} label="Unit cost (Rs.)" numeric disabled={isSubmitting} />
                    </div>
                    <TextField
                      control={control}
                      name={`items.${idx}.imeisText`}
                      label="IMEIs (optional)"
                      multiline
                      description="One 15-digit IMEI per line. Leave empty for accessories."
                      disabled={isSubmitting}
                    />
                    {fields.length > 1 && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => remove(idx)}>
                        <Trash2 className="size-4" /> Remove item
                      </Button>
                    )}
                  </fieldset>
                ))}

                <div className="flex flex-wrap gap-3">
                  <Button type="button" variant="outline" onClick={() => append(emptyItem)} disabled={isSubmitting}>
                    <Plus className="size-4" /> Add item
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Receive stock
                  </Button>
                </div>
              </FieldGroup>
            </CardContent>
          </form>
        </Card>
      )}

      <Card className="py-2">
        <div className="overflow-x-auto px-2">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Reference</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchases.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-muted-foreground">No purchases yet.</TableCell>
                </TableRow>
              )}
              {purchases.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <p className="font-semibold">{p.reference}</p>
                    <p className="text-xs text-muted-foreground">{p.createdAt ? formatDate(p.createdAt) : ""}</p>
                  </TableCell>
                  <TableCell>{p.supplierName}</TableCell>
                  <TableCell className="text-sm">
                    {p.items.map((i) => `${i.name} × ${i.qty}`).join(", ")}
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatPrice(p.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
