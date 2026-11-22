"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

// Config-driven chhota CRUD manager (coupons, FAQs, blog). Validation server par (zod); yahan sirf form.
// fields: [{ name, label, type: text|textarea|number|select|switch|date, options?, hint?, rows?, placeholder?, nullable?, readOnlyOnEdit? }]
export function CrudManager({ singular, items, columns, fields, blank, toForm, saveAction, deleteAction, editable, empty }) {
  const router = useRouter();
  const [dialog, setDialog] = useState(null); // { item } | { item: null }
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    const res = await deleteAction({ id: deleting.id });
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(`${singular} deleted.`);
    setDeleting(null);
    router.refresh();
  }

  return (
    <>
      {editable && (
        <div className="flex justify-end">
          <Button type="button" onClick={() => setDialog({ item: null })}>
            <Plus className="size-4" /> Add {singular}
          </Button>
        </div>
      )}
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <Card className="py-2">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((c) => (
                  <TableHead key={c.key}>{c.label}</TableHead>
                ))}
                {editable && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((it) => (
                <TableRow key={it.id}>
                  {columns.map((c) => (
                    <TableCell key={c.key} className="max-w-xs truncate">{c.render ? c.render(it) : String(it[c.key] ?? "")}</TableCell>
                  ))}
                  {editable && (
                    <TableCell className="text-right whitespace-nowrap">
                      <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${singular}`} onClick={() => setDialog({ item: it })}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${singular}`} onClick={() => setDeleting(it)}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      {dialog && (
        <FormDialog key={dialog.item?.id ?? "new"} item={dialog.item} singular={singular} fields={fields} blank={blank} toForm={toForm} saveAction={saveAction} onClose={() => setDialog(null)} />
      )}
      {deleting && (
        <Dialog open onOpenChange={(o) => !o && !busy && setDeleting(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete this {singular}?</DialogTitle>
              <DialogDescription>This cannot be undone.</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setDeleting(null)} disabled={busy}>Cancel</Button>
              <Button type="button" variant="destructive" onClick={remove} disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" />} Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function FormDialog({ item, singular, fields, blank, toForm, saveAction, onClose }) {
  const router = useRouter();
  const editing = !!item;
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: item ? toForm(item) : blank });

  async function onSubmit(values) {
    const out = { ...values };
    for (const f of fields) {
      if (f.type === "number") {
        const v = values[f.name];
        out[f.name] = v === "" || v === null || v === undefined ? (f.nullable ? null : Number.NaN) : Number(v);
      }
    }
    const res = await saveAction(out);
    if (!res.ok) return toast.error(res.error);
    toast.success(`${singular} saved.`);
    onClose();
    router.refresh();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !isSubmitting && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${singular}` : `Add ${singular}`}</DialogTitle>
          <DialogDescription>Changes appear in the store right away.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {fields.map((f) => (
              <Controller
                key={f.name}
                name={f.name}
                control={control}
                render={({ field, fieldState }) => {
                  const id = `cm-${f.name}`;
                  const disabled = isSubmitting || (editing && f.readOnlyOnEdit);
                  if (f.type === "switch") {
                    return (
                      <Field orientation="horizontal">
                        <Switch id={id} checked={!!field.value} onCheckedChange={field.onChange} disabled={disabled} />
                        <FieldLabel htmlFor={id} className="font-normal">{f.label}</FieldLabel>
                      </Field>
                    );
                  }
                  return (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={id}>{f.label}</FieldLabel>
                      {f.type === "textarea" ? (
                        <Textarea {...field} value={field.value ?? ""} id={id} rows={f.rows ?? 4} placeholder={f.placeholder} disabled={disabled} />
                      ) : f.type === "select" ? (
                        <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
                          <SelectTrigger id={id}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {f.options.map(([v, l]) => (
                              <SelectItem key={v} value={v}>{l}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          id={id}
                          type={f.type === "date" ? "date" : "text"}
                          inputMode={f.type === "number" ? "numeric" : undefined}
                          placeholder={f.placeholder}
                          disabled={disabled}
                        />
                      )}
                      {f.hint && <FieldDescription>{f.hint}</FieldDescription>}
                      {fieldState.error && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  );
                }}
              />
            ))}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />} Save
              </Button>
            </div>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
