"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TextField } from "@/components/admin/form-fields";
import { createSupplierAction } from "@/app/admin/shop-actions";
import { supplierSchema } from "@/lib/validations/shop";

export function SuppliersClient({ suppliers, editable }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(supplierSchema), defaultValues: { name: "", phone: "", email: "", address: "", notes: "" } });

  async function onSubmit(values) {
    const res = await createSupplierAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success("Supplier added.");
    reset();
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <Card className="py-2">
        <div className="overflow-x-auto px-2">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Supplier</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-muted-foreground">No suppliers yet.</TableCell>
                </TableRow>
              )}
              {suppliers.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.address}</p>
                  </TableCell>
                  <TableCell className="text-sm">{[s.phone, s.email].filter(Boolean).join(" · ")}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{s.notes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {editable && (
        <Card className="h-fit">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <CardHeader>
              <CardTitle className="text-base">Add supplier</CardTitle>
              <CardDescription>Used when recording purchases.</CardDescription>
            </CardHeader>
            <CardContent className="mt-4">
              <FieldGroup>
                <TextField control={control} name="name" label="Name" disabled={isSubmitting} />
                <TextField control={control} name="phone" label="Phone" type="tel" disabled={isSubmitting} />
                <TextField control={control} name="email" label="Email" type="email" disabled={isSubmitting} />
                <TextField control={control} name="address" label="Address" disabled={isSubmitting} />
                <TextField control={control} name="notes" label="Notes" multiline disabled={isSubmitting} />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  Add supplier
                </Button>
              </FieldGroup>
            </CardContent>
          </form>
        </Card>
      )}
    </div>
  );
}
