"use client";

import type { AppliedPromo, BasketLine } from "@/data/types";
import type { CheckoutDetails } from "./checkout-store";

/**
 * PLACEHOLDER for SEAM 5 — booking/payment (docs/HANDOFF.md, docs/KNOWN_GAPS.md).
 * The UI-only round fakes "Confirm booking": a short wait, then a made-up reference. Nothing is sent anywhere.
 * The developer replaces this with a server action calling the AH booking service (lines are already held,
 * so it creates the booking from them; marketing consent goes to AH with it), plus the payment step.
 * Demo: add `?fail=booking` to the review URL to see the error state.
 */
export type ConfirmRequest = { lines: BasketLine[]; promo: AppliedPromo | null; customer: CheckoutDetails; marketingConsent: boolean };
export type ConfirmResult = { ok: true; ref: string } | { ok: false };

export async function confirmBooking(request: ConfirmRequest): Promise<ConfirmResult> {
  void request;
  await new Promise((resolve) => setTimeout(resolve, 1200));
  if (new URLSearchParams(window.location.search).get("fail") === "booking") return { ok: false };
  return { ok: true, ref: `AH-${Math.random().toString(36).slice(2, 8).toUpperCase()}` };
}
