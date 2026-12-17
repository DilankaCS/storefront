import type { BasketLine, BookingService, CancellationPolicy, ManagedBooking, Product } from "../types";
import { mockCatalog } from "./catalog";

/**
 * MOCK DATA — demo bookings for Manage booking (docs/ux/manage-booking.md), replaced by the AH API (seam 5).
 * Every tenant gets the same four bookings, built from its own catalogue so titles, photos and currency fit:
 *   AH-DEMO01 confirmed, free to cancel · AH-DEMO02 confirmed, can't be cancelled online (non-refundable item)
 *   AH-DEMO03 cancelled · AH-DEMO04 completed (in the past)
 * They are the signed-in traveller's bookings ("My bookings"). Dates are relative to today, so the states never go stale.
 */
const DEMO_EMAIL = "alex.morgan@example.com";

const DAY = 86_400_000;
const isoDay = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);
const isoTime = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString();

type LineSpec = { product: number; inDays: number; start: string; adults: number; policy: CancellationPolicy };

const FREE_24: CancellationPolicy = { kind: "free", hoursBefore: 24 };
const FREE_48: CancellationPolicy = { kind: "free", hoursBefore: 48 };
const NON_REFUNDABLE: CancellationPolicy = { kind: "nonRefundable" };

const SPECS: Record<string, { createdDaysAgo: number; cancelledDaysAgo?: number; lines: LineSpec[] }> = {
  "AH-DEMO01": { createdDaysAgo: 6, lines: [
    { product: 0, inDays: 21, start: "09:00", adults: 2, policy: FREE_24 },
    { product: 1, inDays: 28, start: "14:00", adults: 2, policy: FREE_24 },
  ] },
  "AH-DEMO02": { createdDaysAgo: 9, lines: [
    { product: 2, inDays: 10, start: "09:30", adults: 2, policy: NON_REFUNDABLE },
    { product: 3, inDays: 12, start: "11:00", adults: 2, policy: FREE_48 },
  ] },
  "AH-DEMO03": { createdDaysAgo: 18, cancelledDaysAgo: 3, lines: [
    { product: 1, inDays: 12, start: "10:00", adults: 2, policy: FREE_24 },
    { product: 3, inDays: 16, start: "15:00", adults: 2, policy: FREE_24 },
  ] },
  "AH-DEMO04": { createdDaysAgo: 40, lines: [
    { product: 0, inDays: -10, start: "09:00", adults: 2, policy: FREE_24 },
    { product: 2, inDays: -8, start: "14:00", adults: 2, policy: FREE_24 },
  ] },
};

function line(ref: string, i: number, spec: LineSpec, product: Product): BasketLine {
  const date = isoDay(spec.inDays);
  const unit = product.price.amount;
  const total = product.price.basis === "person" ? unit * spec.adults : unit;
  return {
    id: `${ref}-${i + 1}`,
    request: { slug: product.slug, optionId: `${product.slug}|${date}|${spec.start}`, counts: { adult: spec.adults }, answers: {} },
    product: { slug: product.slug, type: product.type, title: product.title, image: product.image, location: product.location.name },
    when: { date, start: spec.start },
    people: [{ bandId: "adult", label: "Adults", count: spec.adults, unitPrice: product.price.basis === "person" ? unit : null }],
    answers: [],
    price: { total, unit, currency: product.price.currency, basis: product.price.basis },
    cancellation: spec.policy,
    holdUntil: isoTime(-30),
    status: "held",
  };
}

function build(tenant: string, ref: string): ManagedBooking | null {
  const spec = SPECS[ref];
  const products = mockCatalog[tenant]?.products;
  if (!spec || !products?.length) return null;
  const lines = spec.lines.map((s, i) => line(ref, i, s, products[s.product % products.length]));
  const subtotal = lines.reduce((n, l) => n + l.price.total, 0);
  return {
    ref,
    createdAt: isoTime(-spec.createdDaysAgo),
    lines,
    promo: null,
    totals: { count: lines.length, subtotal, discount: 0, total: subtotal },
    customer: { firstName: "Alex", lastName: "Morgan", email: DEMO_EMAIL, country: "NO", phone: "412 34 567" },
    cancellation: spec.cancelledDaysAgo === undefined ? null : { cancelledAt: isoTime(-spec.cancelledDaysAgo), refund: subtotal, ref: `CX-${ref.slice(3)}` },
  };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const mockBookingService: BookingService = {
  async list(tenant) {
    await wait(400);
    return Object.keys(SPECS)
      .map((ref) => build(tenant, ref))
      .filter((b): b is ManagedBooking => b !== null);
  },
  async get(tenant, ref) {
    await wait(300);
    return build(tenant, ref);
  },
};
