import type { DurationBucket, SortKey } from "@/data/types";

/**
 * The listing page's state. It lives in the URL (UX_GUIDELINES §3.1/§4.2) so every view
 * can be shared, bookmarked and restored with Back. Used on both server and client.
 */
export type ListingQuery = {
  q: string;
  category: string[];
  duration: DurationBucket[];
  sort: SortKey;
  page: number;
  /** "grid" (default) or "map". Map is ignored when the tenant has the map feature off. */
  view: ListingViewMode;
};

export type ListingViewMode = "grid" | "map";

export const DURATION_BUCKETS: DurationBucket[] = ["upTo2h", "2to4h", "4to8h", "fullDay"];

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const list = (v: string | string[] | undefined) =>
  [...new Set((first(v) ?? "").split(",").map((s) => s.trim()).filter(Boolean))];

/** Parses URL params. Unknown or invalid values are ignored, never an error (TENANTS.md §3). */
export function parseListingQuery(raw: RawParams, allowedSorts: SortKey[], allowedCategories: string[]): ListingQuery {
  const sortRaw = first(raw.sort) as SortKey | undefined;
  const pageNum = Number.parseInt(first(raw.page) ?? "1", 10);
  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    category: list(raw.category).filter((c) => allowedCategories.includes(c)),
    duration: list(raw.duration).filter((d): d is DurationBucket => DURATION_BUCKETS.includes(d as DurationBucket)),
    sort: sortRaw && allowedSorts.includes(sortRaw) ? sortRaw : (allowedSorts[0] ?? "recommended"),
    page: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1,
    view: first(raw.view) === "map" ? "map" : "grid",
  };
}

/** Serialises the query, leaving out defaults so URLs stay short and readable. */
export function listingQueryToString(query: ListingQuery, defaultSort: SortKey): string {
  const parts: string[] = [];
  if (query.q) parts.push(`q=${encodeURIComponent(query.q)}`);
  if (query.category.length) parts.push(`category=${query.category.map(encodeURIComponent).join(",")}`);
  if (query.duration.length) parts.push(`duration=${query.duration.join(",")}`);
  if (query.sort !== defaultSort) parts.push(`sort=${query.sort}`);
  if (query.page > 1) parts.push(`page=${query.page}`);
  if (query.view === "map") parts.push("view=map");
  return parts.join("&");
}

export function listingHref(basePath: string, query: ListingQuery, defaultSort: SortKey): string {
  const qs = listingQueryToString(query, defaultSort);
  return qs ? `${basePath}?${qs}` : basePath;
}
