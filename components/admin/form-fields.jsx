"use client";

import { Controller } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const numOrEmpty = (v) => (v === null || v === undefined || Number.isNaN(v) ? "" : v);

// Admin forms ke liye chhote RHF + shadcn Field wrappers.
export function TextField({ control, name, label, id, numeric = false, multiline = false, description, ...props }) {
  const inputId = id ?? `f-${name.replace(/\./g, "-")}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
          {multiline ? (
            <Textarea {...field} id={inputId} rows={3} aria-invalid={fieldState.invalid} {...props} />
          ) : numeric ? (
            <Input
              id={inputId}
              inputMode="numeric"
              value={numOrEmpty(field.value)}
              onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
              {...props}
            />
          ) : (
            <Input {...field} value={field.value ?? ""} id={inputId} aria-invalid={fieldState.invalid} {...props} />
          )}
          {description && <FieldDescription>{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function SelectField({ control, name, label, options, placeholder = "Select...", id, ...props }) {
  const selectId = id ?? `f-${name.replace(/\./g, "-")}`;
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={selectId}>{label}</FieldLabel>
          <Select value={field.value} onValueChange={field.onChange} {...props}>
            <SelectTrigger id={selectId} aria-invalid={fieldState.invalid}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
