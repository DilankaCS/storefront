"use client";

import { useSyncExternalStore } from "react";
import type { DictKey } from "@/i18n/en";
import { isPhoneNumber } from "@/lib/countries";

/**
 * The lead traveller's details during checkout (docs/ux/checkout.md §10). Kept in sessionStorage, not
 * localStorage: personal data shouldn't outlive the browser session. Cleared after a booking is confirmed.
 * If storage is blocked (private mode), the details last for this page only.
 */

export type CheckoutDetails = { firstName: string; lastName: string; email: string; country: string; phone: string };
export type DetailField = Exclude<keyof CheckoutDetails, "country">;

export const EMPTY_DETAILS: CheckoutDetails = { firstName: "", lastName: "", email: "", country: "", phone: "" };

const key = (tenant: string) => `ah-checkout:v1:${tenant}`;
const listeners = new Set<() => void>();
const memory = new Map<string, string>();
const parsed = new Map<string, { raw: string | null; value: CheckoutDetails }>();

function readRaw(tenant: string): string | null {
  try {
    return window.sessionStorage.getItem(key(tenant));
  } catch {
    return memory.get(key(tenant)) ?? null;
  }
}

export function readDetails(tenant: string): CheckoutDetails {
  const raw = readRaw(tenant);
  const cached = parsed.get(tenant);
  if (cached && cached.raw === raw) return cached.value;
  let value = EMPTY_DETAILS;
  try {
    const data: unknown = raw ? JSON.parse(raw) : null;
    if (data && typeof data === "object") {
      const d = data as Record<string, unknown>;
      const str = (k: keyof CheckoutDetails) => (typeof d[k] === "string" ? (d[k] as string) : "");
      value = { firstName: str("firstName"), lastName: str("lastName"), email: str("email"), country: str("country"), phone: str("phone") };
    }
  } catch {
    value = EMPTY_DETAILS;
  }
  parsed.set(tenant, { raw, value });
  return value;
}

export function writeDetails(tenant: string, details: CheckoutDetails | null) {
  try {
    if (details) window.sessionStorage.setItem(key(tenant), JSON.stringify(details));
    else window.sessionStorage.removeItem(key(tenant));
  } catch {
    if (details) memory.set(key(tenant), JSON.stringify(details));
    else memory.delete(key(tenant));
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Saved details, or null before the browser has read them (server render and first paint). */
export function useStoredDetails(tenant: string): CheckoutDetails | null {
  return useSyncExternalStore(
    subscribe,
    () => readDetails(tenant),
    () => null,
  );
}

/* ---------------------------------------------------------------- Validation */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const FIELD_ORDER: DetailField[] = ["firstName", "lastName", "email", "phone"];

/** The error message key for one field, or null when it's fine. */
export function fieldError(field: DetailField, value: string): DictKey | null {
  const v = value.trim();
  if (field === "firstName") return v ? null : "checkout.error.firstName";
  if (field === "lastName") return v ? null : "checkout.error.lastName";
  if (field === "email") return EMAIL.test(v) ? null : "checkout.error.email";
  return isPhoneNumber(v) ? null : "checkout.error.phone";
}

export function detailErrors(details: CheckoutDetails): Partial<Record<DetailField, DictKey>> {
  const errors: Partial<Record<DetailField, DictKey>> = {};
  for (const field of FIELD_ORDER) {
    const error = fieldError(field, details[field]);
    if (error) errors[field] = error;
  }
  return errors;
}

export const detailsComplete = (details: CheckoutDetails) => Object.keys(detailErrors(details)).length === 0;
