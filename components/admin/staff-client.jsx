"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createStaffAction, setStaffActiveAction, staffResetLinkAction, updateStaffAction } from "@/app/admin/staff-actions";
import { PERMISSIONS, ROLES, ROLE_DEFAULTS, ROLE_LABELS, SUPER_ONLY } from "@/lib/auth/rbac";
import { staffCreateSchema } from "@/lib/validations/staff";

const GRANTABLE = Object.keys(PERMISSIONS).filter((p) => !SUPER_ONLY.includes(p));
const ROLE_CHOICES = ROLES.filter((r) => r !== "SUPER_ADMIN");

function LinkNotice({ link, onClose }) {
  if (!link) return null;
  return (
    <div role="status" className="space-y-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
      <p className="font-semibold">Send this password-setup link to the staff member (shown once):</p>
      <Input readOnly value={link} aria-label="Password setup link" onFocus={(e) => e.target.select()} />
      <Button type="button" size="sm" variant="outline" onClick={onClose}>Done</Button>
    </div>
  );
}

function PermissionPicker({ value, onChange, disabled }) {
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2" disabled={disabled}>
      <legend className="mb-1 text-sm font-semibold">Permissions</legend>
      {GRANTABLE.map((p) => (
        <label key={p} className="flex items-center gap-2 text-sm">
          <Checkbox checked={value.includes(p)} onCheckedChange={(c) => onChange(c ? [...value, p] : value.filter((x) => x !== p))} />
          {PERMISSIONS[p]}
        </label>
      ))}
    </fieldset>
  );
}

function CreateForm({ onLink }) {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm({ resolver: zodResolver(staffCreateSchema), defaultValues: { email: "", displayName: "", role: "SALES", permissions: ROLE_DEFAULTS.SALES } });
  const role = watch("role");

  async function onSubmit(values) {
    const res = await createStaffAction(values);
    if (!res.ok) return toast.error(res.error);
    toast.success(res.data?.existingAccount ? "Added. This person already has an account, so they sign in with their existing password." : "Staff member added.");
    onLink(res.data?.resetLink ?? null);
    reset();
    router.refresh();
  }

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle className="text-base">Add staff</CardTitle>
          <CardDescription>No password is typed here. You get a one-time link for them to set their own.</CardDescription>
        </CardHeader>
        <CardContent className="mt-4">
          <FieldGroup>
            {[["displayName", "Name", "text"], ["email", "Email", "email"]].map(([name, label, type]) => (
              <Controller key={name} name={name} control={control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`st-${name}`}>{label}</FieldLabel>
                  <Input {...field} id={`st-${name}`} type={type} aria-invalid={fieldState.invalid} disabled={isSubmitting} />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )} />
            ))}
            <Controller name="role" control={control} render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="st-role">Role</FieldLabel>
                <Select value={field.value} onValueChange={(v) => { field.onChange(v); setValue("permissions", ROLE_DEFAULTS[v]); }} disabled={isSubmitting}>
                  <SelectTrigger id="st-role"><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLE_CHOICES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            )} />
            <Controller name="permissions" control={control} render={({ field }) => <PermissionPicker value={field.value ?? ROLE_DEFAULTS[role]} onChange={field.onChange} disabled={isSubmitting} />} />
            <Button type="submit" disabled={isSubmitting}>{isSubmitting && <Loader2 className="size-4 animate-spin" />} Add staff</Button>
          </FieldGroup>
        </CardContent>
      </form>
    </Card>
  );
}

function Member({ m, isMe, editable, onLink }) {
  const router = useRouter();
  const [role, setRole] = useState(m.role);
  const [perms, setPerms] = useState(m.permissions);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const locked = m.role === "SUPER_ADMIN" || isMe || !editable;

  async function run(fn, input, ok) {
    setBusy(true);
    const res = await fn(input);
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    toast.success(ok);
    if (res.data?.resetLink) onLink(res.data.resetLink);
    router.refresh();
    return true;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
          {m.displayName || m.email}
          <span className="flex gap-2">
            <Badge variant="secondary">{ROLE_LABELS[m.role] ?? m.role}</Badge>
            <Badge variant={m.active ? "mint" : "outline"}>{m.active ? "Active" : "Disabled"}</Badge>
          </span>
        </CardTitle>
        <p className="text-xs text-muted-foreground">{m.email}{isMe && " · you"}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {locked ? (
          <p className="text-xs text-muted-foreground">{m.role === "SUPER_ADMIN" ? "Super admin access is managed only through the super-admin script." : isMe ? "You cannot change your own access." : ""}</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setOpen((v) => !v)} aria-expanded={open}>Edit access</Button>
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => run(setStaffActiveAction, { uid: m.uid, active: !m.active }, m.active ? "Access disabled." : "Access enabled.")}>{m.active ? "Disable" : "Enable"}</Button>
              <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => run(staffResetLinkAction, { uid: m.uid }, "Link created.")}>New password link</Button>
            </div>
            {open && (
              <div className="space-y-3 border-t pt-3">
                <Select value={role} onValueChange={(v) => { setRole(v); setPerms(ROLE_DEFAULTS[v]); }} disabled={busy}>
                  <SelectTrigger aria-label="Role" className="w-48"><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLE_CHOICES.map((r) => <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>)}</SelectContent>
                </Select>
                <PermissionPicker value={perms} onChange={setPerms} disabled={busy} />
                <Button type="button" size="sm" disabled={busy} onClick={() => run(updateStaffAction, { uid: m.uid, role, permissions: perms }, "Access updated.")}>Save access</Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function StaffClient({ staff, meUid, editable }) {
  const [link, setLink] = useState(null);
  return (
    <div className="space-y-4">
      <LinkNotice link={link} onClose={() => setLink(null)} />
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <ul className="space-y-3">
          {staff.length === 0 && <li className="text-sm text-muted-foreground">No staff yet.</li>}
          {staff.map((m) => <li key={m.uid}><Member m={m} isMe={m.uid === meUid} editable={editable} onLink={setLink} /></li>)}
        </ul>
        {editable && <CreateForm onLink={setLink} />}
      </div>
    </div>
  );
}
