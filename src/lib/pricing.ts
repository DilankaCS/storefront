import type { AppliedPromo, BasketLine, ParticipantBand, PriceBasis } from "@/data/types";

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Honest total for one option and a group of people. Shared by the booking widget and the basket, so the
 * price the traveller saw in the widget is exactly the price on the basket line.
 * - Per-person products: each group pays its own price. Group prices are set against the product's base
 *   price, so a dearer or cheaper slot scales them alike. A group without its own price pays the slot price.
 * - Per-group / per-booking products: the option's flat price.
 */
export function priceSelection(input: {
  option: { amount: number; basis: PriceBasis };
  basePrice: number;
  bands: ParticipantBand[];
  counts: Record<string, number>;
}): { total: number; perBand: { bandId: string; unitPrice: number | null }[] } {
  const { option, basePrice, bands, counts } = input;
  if (option.basis !== "person") {
    return { total: option.amount, perBand: bands.map((b) => ({ bandId: b.id, unitPrice: null })) };
  }
  const factor = basePrice > 0 ? option.amount / basePrice : 1;
  const perBand = bands.map((b) => ({ bandId: b.id, unitPrice: round2(b.price !== undefined ? b.price * factor : option.amount) }));
  const total = perBand.reduce((sum, p) => sum + (counts[p.bandId] ?? 0) * (p.unitPrice ?? 0), 0);
  return { total: round2(total), perBand };
}

/**
 * Lines that count towards the total: held, and the hold hasn't ended. `now` = 0 means "time not known yet"
 * (server render), so holds aren't judged.
 */
export const isPayable = (line: BasketLine, now = 0) => line.status === "held" && (now === 0 || new Date(line.holdUntil).getTime() > now);

/** Saving from a promo code on a subtotal. */
export const promoDiscount = (subtotal: number, promo: AppliedPromo) => (subtotal > 0 ? round2((subtotal * promo.percentOff) / 100) : 0);

/** Basket totals. Used by the basket now and by checkout later, so both always show the same amount. */
export function basketTotals(lines: BasketLine[], promo: AppliedPromo | null, now = 0) {
  const payable = lines.filter((l) => isPayable(l, now));
  const subtotal = round2(payable.reduce((sum, l) => sum + l.price.total, 0));
  const discount = promo ? promoDiscount(subtotal, promo) : 0;
  return { count: payable.length, subtotal, discount, total: round2(subtotal - discount) };
}
