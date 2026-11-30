import type { DurationBucket, Product, ProductSearchResult, ProductService, SortKey } from "../types";
import { mockCatalog } from "./catalog";
import { buildDetail } from "./details";

/**
 * Mock implementation of ProductService. Behaves like a real API:
 * async, simulated latency, and an optional simulated failure
 * (set MOCK_FAIL=search or MOCK_FAIL=detail in .env.local to see the error states).
 */

const LATENCY_MS = Number(process.env.MOCK_LATENCY_MS ?? 350);
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function durationBucketOf(minutes: number): DurationBucket {
  if (minutes <= 120) return "upTo2h";
  if (minutes <= 240) return "2to4h";
  if (minutes <= 480) return "4to8h";
  return "fullDay";
}

// Letters that Unicode doesn't split into "base letter + accent", so NFD alone won't fold them.
// Lets travellers type "tromso", "laerdal", "thingvellir" and still match Tromsø, Lærdal, Þingvellir.
const LETTER_FOLDS: Record<string, string> = { ø: "o", æ: "ae", œ: "oe", ß: "ss", ð: "d", þ: "th", ł: "l", đ: "d" };

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[øæœßðþłđ]/g, (ch) => LETTER_FOLDS[ch] ?? ch);

function matchesText(product: Product, text?: string): boolean {
  if (!text) return true;
  const haystack = normalize(
    [
      product.title,
      product.shortDescription,
      product.location.name,
      product.location.region ?? "",
      product.location.country,
    ].join(" "),
  );
  return normalize(text)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

function sortProducts(products: Product[], sort: SortKey): Product[] {
  const list = [...products];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => a.price.amount - b.price.amount);
    case "price-desc":
      return list.sort((a, b) => b.price.amount - a.price.amount);
    case "rating":
      return list.sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0));
    case "duration-asc":
      return list.sort((a, b) => a.durationMinutes - b.durationMinutes);
    default:
      return list; // "recommended" = catalogue order
  }
}

const emptyDurationCounts = (): Record<DurationBucket, number> => ({ upTo2h: 0, "2to4h": 0, "4to8h": 0, fullDay: 0 });

export const mockProductService: ProductService = {
  async search(query): Promise<ProductSearchResult> {
    await delay(LATENCY_MS);
    if (process.env.MOCK_FAIL === "search") throw new Error("Simulated search failure (MOCK_FAIL=search)");

    const products = mockCatalog[query.tenant]?.products ?? [];
    const base = products.filter((p) => (!query.type || p.type === query.type) && matchesText(p, query.text));

    const inCategory = (p: Product) =>
      query.categoryIds.length === 0 || p.categoryIds.some((id) => query.categoryIds.includes(id));
    const inDuration = (p: Product) =>
      query.durations.length === 0 || query.durations.includes(durationBucketOf(p.durationMinutes));

    const category: Record<string, number> = {};
    for (const p of base.filter(inDuration)) for (const id of p.categoryIds) category[id] = (category[id] ?? 0) + 1;

    const duration = emptyDurationCounts();
    for (const p of base.filter(inCategory)) duration[durationBucketOf(p.durationMinutes)] += 1;

    const filtered = sortProducts(base.filter((p) => inCategory(p) && inDuration(p)), query.sort);
    const pageCount = Math.max(1, Math.ceil(filtered.length / query.pageSize));
    const page = Math.min(Math.max(1, query.page), pageCount);

    return {
      items: filtered.slice((page - 1) * query.pageSize, page * query.pageSize),
      total: filtered.length,
      page,
      pageCount,
      facetCounts: { category, duration },
    };
  },

  async getBySlug(tenant, slug) {
    await delay(LATENCY_MS);
    return mockCatalog[tenant]?.products.find((p) => p.slug === slug) ?? null;
  },

  async getDetail(tenant, slug) {
    await delay(LATENCY_MS);
    if (process.env.MOCK_FAIL === "detail") throw new Error("Simulated detail failure (MOCK_FAIL=detail)");
    const product = mockCatalog[tenant]?.products.find((p) => p.slug === slug);
    return product ? buildDetail(product) : null;
  },

  /** Mock rule: same category first, then the same country. The real rule is an open question (spec §Open questions). */
  async getRelated(tenant, slug, limit) {
    await delay(LATENCY_MS);
    const products = mockCatalog[tenant]?.products ?? [];
    const current = products.find((p) => p.slug === slug);
    if (!current) return [];
    const score = (p: Product) =>
      (p.categoryIds.some((id) => current.categoryIds.includes(id)) ? 2 : 0) + (p.location.country === current.location.country ? 1 : 0);
    return products
      .filter((p) => p.slug !== slug)
      .map((p, i) => ({ p, s: score(p), i }))
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .slice(0, limit)
      .map(({ p }) => p);
  },

  async getCategories(tenant) {
    return mockCatalog[tenant]?.categories ?? [];
  },
};
