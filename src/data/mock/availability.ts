import { addDays, daysBetween, eachDay, weekday } from "@/lib/dates";
import { productTypes } from "../product-types";
import type { AvailabilityOption, AvailabilityService, Product } from "../types";
import { mockCatalog } from "./catalog";

/**
 * MOCK availability (replaced by the AH API later, see docs/HANDOFF.md seam 3).
 * Deterministic: the same product and date always give the same answer, so the demo is repeatable.
 * - Slots: 1–3 start times a day; some days closed or sold out; low "left" counts on some slots.
 * - Departures: weekly on a fixed weekday, some weeks skipped or sold out.
 * - reserve(): an option with 1–2 places left always fails as "just booked", to show that state.
 * Set MOCK_FAIL=availability to see the error state.
 */

const LATENCY_MS = Number(process.env.MOCK_LATENCY_MS ?? 350) + 250;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

const TIMES = ["08:00", "09:00", "10:00", "11:30", "13:00", "14:00", "16:30", "18:00", "19:30"];

/** Products sold by rate (an option per day) instead of by start time. */
const RATES: Record<string, { id: string; label: string; amount: number }[]> = {
  "aurora-sky-station-abisko": [
    { id: "entry", label: "Evening entry", amount: 1290 },
    { id: "dinner", label: "Evening entry with 4-course dinner", amount: 2490 },
    { id: "photo", label: "Evening entry with photo guide", amount: 1790 },
  ],
  "stockholm-archipelago-boat": [
    { id: "loop", label: "Archipelago loop (2.5 h)", amount: 49 },
    { id: "pass", label: "Hop-on hop-off day pass", amount: 79 },
  ],
  "lake-garda-paddleboard": [
    { id: "group", label: "Group lesson", amount: 45 },
    { id: "private", label: "Private lesson", amount: 95 },
    { id: "rental", label: "Board rental only (2 h)", amount: 25 },
  ],
};

function findProduct(tenant: string, slug: string): Product | undefined {
  return mockCatalog[tenant]?.products.find((p) => p.slug === slug);
}

function slotsFor(product: Product, date: string): AvailabilityOption[] {
  const h = hash(`${product.slug}|${date}`);
  if (h % 11 === 0) return []; // closed that day
  const rates = RATES[product.slug];
  if (rates) {
    return rates.map((r) => {
      const remaining = h % 9 === 4 ? 0 : Math.max(0, (hash(`${product.slug}|${date}|${r.id}`) % 16) - 3);
      return { id: `${product.slug}|${date}|${r.id}`, date, label: r.label, price: { amount: r.amount, currency: product.price.currency, basis: product.price.basis }, remaining, soldOut: remaining === 0 };
    });
  }
  const count = product.durationMinutes > 480 ? 1 : product.durationMinutes > 240 ? 2 : 3;
  const offset = hash(product.slug) % (TIMES.length - count);
  const daySoldOut = h % 9 === 4;
  return TIMES.slice(offset, offset + count).map((start) => {
    const remaining = daySoldOut ? 0 : Math.max(0, (hash(`${product.slug}|${date}|${start}`) % 16) - 3);
    return {
      id: `${product.slug}|${date}|${start}`,
      date,
      start,
      price: { amount: product.price.amount, currency: product.price.currency, basis: product.price.basis },
      remaining,
      soldOut: remaining === 0,
    };
  });
}

function departureFor(product: Product, date: string): AvailabilityOption | null {
  if (weekday(date) !== hash(product.slug) % 7) return null;
  const h = hash(`${product.slug}|${date}`);
  if (h % 5 === 0) return null; // no departure that week
  const days = Math.max(2, Math.round(product.durationMinutes / 1440));
  const remaining = Math.max(0, (h % 12) - 2);
  const amount = Math.round((product.price.amount * (1 + (h % 3) * 0.06)) / 10) * 10;
  return {
    id: `${product.slug}|${date}`,
    date,
    end: addDays(date, days - 1),
    nights: days - 1,
    price: { amount, currency: product.price.currency, basis: product.price.basis },
    remaining,
    soldOut: remaining === 0,
  };
}

function optionsFor(product: Product, from: string, to: string): AvailabilityOption[] {
  const mode = productTypes[product.type].availability?.mode;
  return eachDay(from, to).flatMap((d) => (mode === "departures" ? (departureFor(product, d) ?? []) : slotsFor(product, d)));
}

const isOpen = (o: AvailabilityOption) => !o.soldOut;

/** Nearest open dates before (never before today) and after a range, searching up to 60 days each way. */
function nearestTo(product: Product, from: string, to: string, today: string): string[] {
  const out: string[] = [];
  for (let i = 1; i <= 60; i++) {
    const d = addDays(from, -i);
    if (d < today) break;
    if (optionsFor(product, d, d).some(isOpen)) {
      out.push(d);
      break;
    }
  }
  for (let i = 1; i <= 60; i++) {
    const d = addDays(to, i);
    if (optionsFor(product, d, d).some(isOpen)) {
      out.push(d);
      break;
    }
  }
  return out;
}

export const mockAvailabilityService: AvailabilityService = {
  async getAvailability({ tenant, slug, from, to, today }) {
    await delay(LATENCY_MS);
    if (process.env.MOCK_FAIL === "availability") throw new Error("Simulated availability failure (MOCK_FAIL=availability)");
    const product = findProduct(tenant, slug);
    if (!product || to < from || daysBetween(from, to) > 400) return { from, to, options: [], nearest: [] };
    const options = optionsFor(product, from, to);
    return { from, to, options, nearest: options.some(isOpen) ? [] : nearestTo(product, from, to, today) };
  },

  async reserve({ tenant, slug, optionId, participants }) {
    await delay(LATENCY_MS);
    const product = findProduct(tenant, slug);
    const date = optionId.split("|")[1];
    if (!product || !date) return { ok: false, reason: "justBooked", alternatives: [] };
    const option = optionsFor(product, date, date).find((o) => o.id === optionId);
    const fits = (o: AvailabilityOption) => isOpen(o) && (o.remaining === null || (o.remaining > 2 && o.remaining >= participants));
    if (option && fits(option)) return { ok: true, optionId };
    // Alternatives: other open slots that day and the next two, or the next open departures.
    const mode = productTypes[product.type].availability?.mode;
    const window = mode === "departures" ? optionsFor(product, addDays(date, 1), addDays(date, 120)) : optionsFor(product, date, addDays(date, 2));
    return { ok: false, reason: "justBooked", alternatives: window.filter((o) => o.id !== optionId && fits(o)).slice(0, 4) };
  },
};

/** One option by id, as the availability mock would return it (used by the mock basket). */
export function findMockOption(tenant: string, slug: string, optionId: string): AvailabilityOption | null {
  const product = findProduct(tenant, slug);
  const date = optionId.split("|")[1];
  if (!product || !date) return null;
  return optionsFor(product, date, date).find((o) => o.id === optionId) ?? null;
}

/** Stable small number from a string, for staged mock behaviour. */
export const mockHash = hash;
