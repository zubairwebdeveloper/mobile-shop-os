"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { ArrowRight, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
import { Reveal } from "@/components/animations/reveal";

// Config-driven chhota CRUD manager (coupons, FAQs, blog). Validation server par (zod); yahan sirf form.
// fields: [{ name, label, type: text|textarea|number|select|switch|date, options?, hint?, rows?, placeholder?, nullable?, readOnlyOnEdit? }]
export function CrudManager({ singular, items, columns, fields, blank, toForm, saveAction, deleteAction, editable, empty }) {
  const router = useRouter();
  const [dialog, setDialog] = useState(null); // { item } | { item: null }
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const searchRef = useRef(null);
  const dialogOpen = !!dialog || !!deleting;

  // Search: har column ki value mein dhoondta hai.
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((it) => columns.some((c) => String(it[c.key] ?? "").toLowerCase().includes(needle)) || String(it.name ?? it.title ?? it.code ?? "").toLowerCase().includes(needle));
  }, [items, columns, q]);

  // "/" = search par focus, "n" = naya add (form fields ya dialog khula ho to band).
  useEffect(() => {
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || dialogOpen) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === "n" && editable) {
        e.preventDefault();
        setDialog({ item: null });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogOpen, editable]);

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
      <div className="flex flex-wrap items-center justify-between gap-3 ">
        {items.length > 0 ? (
          <label className="relative min-w-52 max-w-sm flex-1">
            <span className="sr-only">Search {singular}s (press / to focus)</span>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQ("")} placeholder={`Search ${singular}s`} className="pl-9" />
          </label>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3">
          {items.length > 0 && <p className="text-sm text-muted-foreground" aria-live="polite">{rows.length} of {items.length}</p>}
          {editable && (
            <Button type="button" onClick={() => setDialog({ item: null })} className="group/add transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95">
              <Plus className="size-4 transition-transform duration-300 group-hover/add:rotate-90" /> Add {singular}
              <kbd aria-hidden="true" className="ml-1 hidden rounded bg-white/20 px-1.5 text-[10px] font-bold sm:inline">N</kbd>
            </Button>
          )}
        </div>
      </div>
      {items.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm text-muted-foreground">{empty}</p>
          {editable && (
            <Button type="button" variant="outline" onClick={() => setDialog({ item: null })} className="group/e">
              Add {singular} <ArrowRight className="size-4 transition-transform duration-200 group-hover/e:translate-x-1" />
            </Button>
          )}
        </div>
      ) : (
        <Reveal y={14}>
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
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columns.length + (editable ? 1 : 0)} className="py-8 text-center text-muted-foreground">No {singular} matches "{q}".</TableCell>
                </TableRow>
              )}
              {rows.map((it) => (
                <TableRow key={it.id} className="group/row transition-colors">
                  {columns.map((c) => (
                    <TableCell key={c.key} className="max-w-xs truncate">{c.render ? c.render(it) : String(it[c.key] ?? "")}</TableCell>
                  ))}
                  {editable && (
                    <TableCell className="text-right whitespace-nowrap">
                      <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${singular}`} onClick={() => setDialog({ item: it })} className="group/ed">
                        <Pencil className="size-4 transition-transform duration-200 group-hover/ed:-rotate-12 group-hover/ed:scale-110" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${singular}`} onClick={() => setDeleting(it)} className="group/del">
                        <Trash2 className="size-4 text-destructive transition-transform duration-200 group-hover/del:scale-110 group-hover/del:rotate-6" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        </Reveal>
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
              <Button type="submit" disabled={isSubmitting} className="group/sv relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95">
                <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-white/20 transition-transform duration-500 ease-out group-hover/sv:scale-x-100" />
                <span className="relative flex items-center gap-1.5">
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />} Save
                  {!isSubmitting && <ArrowRight className="size-4 -ml-1 w-0 opacity-0 transition-all duration-300 group-hover/sv:ml-0 group-hover/sv:w-4 group-hover/sv:opacity-100" />}
                </span>
              </Button>
            </div>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
