"use client";

import type { BookingCancellation } from "@/data/types";

/**
 * PLACEHOLDER for SEAM 5 — booking (docs/HANDOFF.md, docs/KNOWN_GAPS.md).
 * The UI-only round fakes "Cancel booking": a short wait, then a made-up cancellation reference. Nothing is sent
 * anywhere, and the result only lives on the page (a refresh shows the booking as before).
 * The developer replaces this with a server action calling the AH booking service, which decides the refund.
 * Demo: add `?fail=cancel` to the booking URL to see the error state.
 */
export type CancelResult = { ok: true; cancellation: BookingCancellation } | { ok: false };

export async function cancelBooking(ref: string, refund: number): Promise<CancelResult> {
  await new Promise((resolve) => setTimeout(resolve, 1200));
  if (new URLSearchParams(window.location.search).get("fail") === "cancel") return { ok: false };
  const cx = `CX-${ref.replace(/^AH-/, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  return { ok: true, cancellation: { cancelledAt: new Date().toISOString(), refund, ref: cx } };
}
