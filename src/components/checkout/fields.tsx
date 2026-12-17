"use client";

import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { AlertIcon } from "@/components/icons";

/**
 * Checkout form field: label above, optional hint, error under the field (docs/ux/checkout.md §5).
 * The input points to its hint and error with aria-describedby. Look: .ah-field (--ah-form-field-* tokens).
 */
export function TextField({
  id,
  label,
  hint,
  error,
  part,
  ...input
}: { id: string; label: string; hint?: string; error?: string | null; part: string; ref?: Ref<HTMLInputElement> } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div data-ah="form-field" data-ah-part={part} data-ah-state={error ? "error" : undefined} className="grid content-start gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input
        id={id}
        className="ah-field"
        aria-invalid={error ? true : undefined}
        aria-describedby={[error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined}
        {...input}
      />
      {/* Error replaces the hint while there is one (one quiet line under the field, never two). */}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : hint && <FieldHint id={`${id}-hint`}>{hint}</FieldHint>}
    </div>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium" style={{ color: "var(--ah-form-field-label)" }}>
      {children}
    </label>
  );
}

export function FieldHint({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="text-[0.8125rem] leading-snug" style={{ color: "var(--ah-form-field-hint)" }}>
      {children}
    </p>
  );
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} data-ah-part="error" className="flex items-start gap-1.5 text-[0.8125rem] leading-snug font-medium text-danger">
      <AlertIcon size={16} className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}
