import { randomUUID } from "node:crypto";
import { priceSelection } from "@/lib/pricing";
import { DEFAULT_BAND_ID } from "../product-types";
import type { AppliedPromo, AvailabilityOption, BasketLine, BasketLineRequest, BasketService, ProductDetail } from "../types";
import { findMockOption, mockHash } from "./availability";
import { mockCatalog } from "./catalog";
import { buildDetail } from "./details";

/**
 * MOCK basket service (replaced by the AH API later, see docs/HANDOFF.md seam 3).
 * - Holds last MOCK_HOLD_MINUTES (default 30, as in BookNordics). Set it to 1 to demo the warning and expiry.
 * - Re-check after a hold ends is staged so every state can be demoed:
 *   sold-out options → unavailable; past dates → date passed; about 1 in 3 options → price up 8%.
 * - MOCK_FAIL=basket makes every call fail (error states).
 */

const LATENCY_MS = Number(process.env.MOCK_LATENCY_MS ?? 350);
const HOLD_MS = Number(process.env.MOCK_HOLD_MINUTES ?? 30) * 60_000;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sample promo codes per tenant (mock data). */
const PROMO_CODES: Record<string, AppliedPromo[]> = {
  booknordics: [
    { code: "NORDIC10", percentOff: 10 },
    { code: "WELCOME5", percentOff: 5 },
  ],
  farout: [{ code: "AURORA15", percentOff: 15 }],
  "demo-alt": [
    { code: "TRAIL10", percentOff: 10 },
    { code: "SUMMIT20", percentOff: 20 },
  ],
};

function fail() {
  if (process.env.MOCK_FAIL === "basket") throw new Error("Simulated basket failure (MOCK_FAIL=basket)");
}

const holdFromNow = () => new Date(Date.now() + HOLD_MS).toISOString();
const todayUTC = () => new Date().toISOString().slice(0, 10);

function detailOf(tenant: string, slug: string): ProductDetail | null {
  const product = mockCatalog[tenant]?.products.find((p) => p.slug === slug);
  return product ? buildDetail(product) : null;
}

function bandsOf(detail: ProductDetail) {
  // Products without groups have one default group; the UI names it from the product-type definition.
  return detail.booking?.bands?.length ? detail.booking.bands : [{ id: DEFAULT_BAND_ID, label: "", min: 1 }];
}

/** Clamps people per group to the product's limits. Returns null when the group isn't valid. */
function validCounts(detail: ProductDetail, counts: Record<string, number>): Record<string, number> | null {
  const bands = bandsOf(detail);
  const out = Object.fromEntries(bands.map((b) => [b.id, Math.max(0, Math.floor(counts[b.id] ?? 0))]));
  const total = Object.values(out).reduce((a, n) => a + n, 0);
  const minTotal = detail.booking?.minTotal ?? 1;
  const maxTotal = detail.booking?.maxTotal ?? 10;
  const withinBands = bands.every((b) => out[b.id] >= (b.min ?? 0) && out[b.id] <= (b.max ?? Infinity));
  return withinBands && total >= minTotal && total <= maxTotal ? out : null;
}

/** Builds a priced line from a request and the option as it is now. */
function buildLine(detail: ProductDetail, request: BasketLineRequest, option: AvailabilityOption, id: string): BasketLine {
  const bands = bandsOf(detail);
  const priced = priceSelection({ option: option.price, basePrice: detail.price.amount, bands, counts: request.counts });
  const questions = detail.booking?.questions ?? [];
  return {
    id,
    request,
    product: { slug: detail.slug, type: detail.type, title: detail.title, image: detail.image, location: detail.location.name },
    when: { date: option.date, start: option.start, label: option.label, end: option.end, nights: option.nights },
    people: bands
      .filter((b) => (request.counts[b.id] ?? 0) > 0)
      .map((b) => ({ bandId: b.id, label: b.label, count: request.counts[b.id], unitPrice: priced.perBand.find((p) => p.bandId === b.id)?.unitPrice ?? null })),
    answers: questions.flatMap((q) => {
      const answer = q.options.find((o) => o.id === request.answers[q.id]);
      return answer ? [{ questionId: q.id, question: q.label, answer: answer.label }] : [];
    }),
    price: { total: priced.total, unit: option.price.amount, currency: option.price.currency, basis: option.price.basis },
    cancellation: detail.cancellation,
    holdUntil: holdFromNow(),
    status: "held",
  };
}

export const mockBasketService: BasketService = {
  async addLine(tenant, request) {
    await delay(LATENCY_MS);
    fail();
    const detail = detailOf(tenant, request.slug);
    if (!detail || !detail.bookable) return { ok: false, reason: "invalid" };
    const counts = validCounts(detail, request.counts);
    const missingAnswer = (detail.booking?.questions ?? []).some((q) => q.required && !q.options.some((o) => o.id === request.answers[q.id]));
    if (!counts || missingAnswer) return { ok: false, reason: "invalid" };
    const option = findMockOption(tenant, request.slug, request.optionId);
    if (!option) return { ok: false, reason: "invalid" };
    if (option.soldOut || option.date < todayUTC()) return { ok: false, reason: "unavailable" };
    return { ok: true, line: buildLine(detail, { ...request, counts }, option, randomUUID()) };
  },

  async recheckLine(tenant, line) {
    await delay(LATENCY_MS);
    fail();
    if (line.when.date < todayUTC()) return { ...line, status: "datePassed" };
    const detail = detailOf(tenant, line.request.slug);
    const option = findMockOption(tenant, line.request.slug, line.request.optionId);
    if (!detail || !option || option.soldOut) return { ...line, status: "unavailable" };
    // Staged price change so the state can be demoed.
    const changed = mockHash(option.id) % 3 === 0 ? { ...option, price: { ...option.price, amount: Math.round(option.price.amount * 1.08) } } : option;
    const fresh = buildLine(detail, line.request, changed, line.id);
    return fresh.price.total !== line.price.total ? { ...fresh, previousTotal: line.price.total } : { ...fresh, previousTotal: line.previousTotal };
  },

  async extendHold(tenant, line) {
    if (new Date(line.holdUntil).getTime() <= Date.now()) return mockBasketService.recheckLine(tenant, line);
    await delay(LATENCY_MS);
    fail();
    return { ...line, holdUntil: holdFromNow() };
  },

  async checkPromo(tenant, code) {
    await delay(LATENCY_MS);
    fail();
    const promo = PROMO_CODES[tenant]?.find((p) => p.code === code.trim().toUpperCase());
    return promo ? { ok: true, promo } : { ok: false };
  },
};
