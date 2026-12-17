import type { BasketLine, ManagedBooking } from "@/data/types";
import { formatDay, formatDeadline } from "@/lib/dates";

/**
 * A booking's status and whether it can be cancelled online (docs/ux/manage-booking.md). Kept simple for now:
 * - Cancelled (it has a cancellation) · Completed (every item has happened) · otherwise Confirmed.
 * - Cancelling is all or nothing, and only online while every item is still inside its free-cancellation window
 *   (full refund). Otherwise the traveller contacts the tenant.
 */
export type BookingStatus = "confirmed" | "cancelled" | "completed";

/** Start of the item in the visitor's clock (product-local time is a gap: KNOWN_GAPS). */
export const lineStart = (line: BasketLine) => new Date(`${line.when.date}T${line.when.start ?? "00:00"}:00`);

/** "Fri 12 Dec, 10:00": when free cancellation ends for this item, as text (the day only if it has no start time). */
export function deadlineText(line: BasketLine, locale: string): string {
  const hours = line.cancellation.kind === "free" ? (line.cancellation.hoursBefore ?? 0) : 0;
  return line.when.start ? formatDeadline(line.when.date, line.when.start, hours, locale) : formatDay(line.when.date, locale);
}

/** When free cancellation ends for this item, or null if it never had it. */
function deadline(line: BasketLine): number | null {
  const c = line.cancellation;
  if (c.kind !== "free" || !c.hoursBefore) return null;
  return lineStart(line).getTime() - c.hoursBefore * 3_600_000;
}

export function bookingState(booking: ManagedBooking, now: number) {
  const status: BookingStatus = booking.cancellation
    ? "cancelled"
    : booking.lines.every((l) => lineStart(l).getTime() <= now)
      ? "completed"
      : "confirmed";
  const deadlines = booking.lines.map(deadline);
  const canCancel = status === "confirmed" && deadlines.every((d) => d !== null && d > now);
  // Why a confirmed booking can't be cancelled online: an item never had free cancellation, or its window ended.
  const reason: "nonRefundable" | "ended" | null =
    status !== "confirmed" || canCancel ? null : deadlines.some((d) => d === null) ? "nonRefundable" : "ended";
  // The item whose free cancellation ends first: its deadline is the one that applies to the whole booking.
  let deadlineLine: BasketLine | null = null;
  booking.lines.forEach((line, i) => {
    const d = deadlines[i];
    if (d !== null && (deadlineLine === null || d < (deadline(deadlineLine) ?? Infinity))) deadlineLine = line;
  });
  return { status, canCancel, refund: canCancel ? booking.totals.total : 0, reason, deadlineLine: deadlineLine as BasketLine | null };
}
