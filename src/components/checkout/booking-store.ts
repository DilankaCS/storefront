"use client";

import { useSyncExternalStore } from "react";
import type { AppliedPromo, BasketLine } from "@/data/types";
import type { CheckoutDetails } from "./checkout-store";

/**
 * PLACEHOLDER for SEAM 5 — reading a booking (docs/HANDOFF.md, docs/KNOWN_GAPS.md).
 * Checkout empties the basket and the saved details once a booking is confirmed, so the confirmation page
 * keeps a snapshot of what was booked, for this browser session only (sessionStorage: personal data).
 * With the real AH API the page fetches the booking by its reference instead, and this file goes away.
 */
export type ConfirmedBooking = {
  ref: string;
  /** ISO timestamp. */
  createdAt: string;
  lines: BasketLine[];
  promo: AppliedPromo | null;
  totals: { count: number; subtotal: number; discount: number; total: number };
  customer: CheckoutDetails;
};

const key = (tenant: string, ref: string) => `ah-booking:v1:${tenant}:${ref}`;
const parsed = new Map<string, { raw: string | null; value: ConfirmedBooking | null }>();

export function saveConfirmedBooking(tenant: string, booking: ConfirmedBooking) {
  try {
    window.sessionStorage.setItem(key(tenant, booking.ref), JSON.stringify(booking));
  } catch {
    // Storage blocked: the confirmation page falls back to the reference only.
  }
}

export function readConfirmedBooking(tenant: string, ref: string): ConfirmedBooking | null {
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(key(tenant, ref));
  } catch {
    raw = null;
  }
  const cacheKey = key(tenant, ref);
  const cached = parsed.get(cacheKey);
  if (cached && cached.raw === raw) return cached.value;
  let value: ConfirmedBooking | null = null;
  try {
    const data = raw ? (JSON.parse(raw) as ConfirmedBooking) : null;
    if (data && data.ref === ref && Array.isArray(data.lines) && data.customer) value = data;
  } catch {
    value = null;
  }
  parsed.set(cacheKey, { raw, value });
  return value;
}

const subscribe = () => () => {};

/** The confirmed booking; `undefined` before the browser has read it, `null` when it isn't available here. */
export function useConfirmedBooking(tenant: string, ref: string): ConfirmedBooking | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => readConfirmedBooking(tenant, ref),
    () => undefined,
  );
}
