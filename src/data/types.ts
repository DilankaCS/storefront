/**
 * UI domain types. The UI only ever uses these.
 * When the real AH API arrives, its adapter maps API responses INTO these types —
 * components should not need to change. See docs/HANDOFF.md.
 */

export type ProductTypeKey = "activity" | "accommodation" | "package";
export type PriceBasis = "person" | "group" | "unit";
export type AvailabilityHint = "available" | "limited";
export type DurationBucket = "upTo2h" | "2to4h" | "4to8h" | "fullDay";
export type SortKey = "recommended" | "price-asc" | "price-desc" | "rating" | "duration-asc";

export type Category = {
  id: string;
  label: string;
};

export type Product = {
  id: string;
  slug: string;
  type: ProductTypeKey;
  title: string;
  shortDescription: string;
  image: { src: string; alt: string };
  location: { name: string; region?: string; country: string; lat: number; lng: number };
  categoryIds: string[];
  durationMinutes: number;
  price: { amount: number; currency: string; basis: PriceBasis; isFromPrice: boolean };
  rating?: { average: number; count: number };
  freeCancellation: boolean;
  availability: AvailabilityHint;
};

export type ProductSearchQuery = {
  tenant: string;
  type?: ProductTypeKey;
  text?: string;
  categoryIds: string[];
  durations: DurationBucket[];
  sort: SortKey;
  page: number;
  pageSize: number;
};

export type ProductSearchResult = {
  items: Product[];
  total: number;
  page: number;
  pageCount: number;
  /** Counts per option. Each facet ignores its own selection (standard faceted search). */
  facetCounts: {
    category: Record<string, number>;
    duration: Record<DurationBucket, number>;
  };
};

export interface ProductService extends ProductDetailService {
  search(query: ProductSearchQuery): Promise<ProductSearchResult>;
  getBySlug(tenant: string, slug: string): Promise<Product | null>;
  getCategories(tenant: string): Promise<Category[]>;
}

/* ---------------------------------------------------------------- Product detail */

/** A content block on the product detail page. Order comes from the product-type definition and tenant config. */
export type ContentBlockKey =
  | "highlights"
  | "description"
  | "included"
  | "itinerary"
  | "importantInfo"
  | "meetingPoint"
  | "cancellation"
  | "operator"
  | "related";

/** A key fact shown under the title (and in the booking card). */
export type KeyFactKey = "duration" | "location" | "cancellation";

export type CancellationPolicy = {
  /** Free cancellation up to `hoursBefore` hours before the start, or non-refundable. */
  kind: "free" | "nonRefundable";
  hoursBefore?: number;
  /** Full policy text from the supplier. If missing, the summary sentence is shown instead. */
  text?: string;
};

/**
 * Everything the detail page needs. Every content field is optional: a missing field means
 * the block simply doesn't render (UX_GUIDELINES §5.2).
 */
export type ProductDetail = Product & {
  gallery: { src: string; alt: string }[];
  highlights?: string[];
  /** Paragraphs, separated by a blank line. */
  description?: string;
  included?: string[];
  excluded?: string[];
  itinerary?: { time?: string; title: string; description?: string }[];
  importantInfo?: string[];
  meetingPoint?: { name: string; address: string; directions?: string; lat: number; lng: number };
  cancellation: CancellationPolicy;
  operator?: { name: string; phone?: string; email?: string };
  /** False when nothing can be booked right now (sold out / off season). */
  bookable: boolean;
  /** Who's going and what else the supplier needs. Missing = one "Participants" count, no questions. */
  booking?: BookingSetup;
};

/**
 * A participant group with its own count, e.g. Adults (15–99), Children (4–14), Infants (0–3).
 * Products differ: one "Participants" group, age bands, or "Travellers". Labels are supplier content.
 */
export type ParticipantBand = {
  id: string;
  label: string;
  ageMin?: number;
  ageMax?: number;
  /** Price per person in this group, for per-person products. Missing = the slot's own price. 0 = free. */
  price?: number;
  min?: number;
  max?: number;
  /** Takes a place (counts against "spots left"). Default true; infants on a lap often don't. */
  takesSpot?: boolean;
};

/** Something the supplier needs to know, e.g. pick-up point. Shown once a time or departure is chosen. */
export type BookingQuestion = {
  id: string;
  label: string;
  required: boolean;
  options: { id: string; label: string }[];
};

export type BookingSetup = {
  bands?: ParticipantBand[];
  /** Limits on the whole group ("Min travellers: 1"). */
  minTotal?: number;
  maxTotal?: number;
  questions?: BookingQuestion[];
};

export interface ProductDetailService {
  getDetail(tenant: string, slug: string): Promise<ProductDetail | null>;
  getRelated(tenant: string, slug: string, limit: number): Promise<Product[]>;
}

/* ---------------------------------------------------------------- Availability (booking widget step 1) */

/** How a product is booked: a time slot on a day (activities) or a fixed-length departure (packages). */
export type AvailabilityMode = "slots" | "departures";

/** One bookable thing: a time slot or a departure. Dates are "YYYY-MM-DD", local to the product. */
export type AvailabilityOption = {
  id: string;
  /** Day of the slot, or first day of the departure. */
  date: string;
  /** Start time "HH:mm" (slots). */
  start?: string;
  /** Rate name instead of a start time, e.g. "Evening entry with dinner" (products sold by option, not by time). */
  label?: string;
  /** Last day of the trip (departures). */
  end?: string;
  nights?: number;
  price: { amount: number; currency: string; basis: PriceBasis };
  /** Places left. null = the supplier doesn't share a number. */
  remaining: number | null;
  soldOut: boolean;
};

export type AvailabilityQuery = {
  tenant: string;
  slug: string;
  from: string;
  to: string;
  /** The visitor's today, so "nearest" never suggests a past date. */
  today: string;
};

export type AvailabilityResult = {
  from: string;
  to: string;
  /** Every option in the range, sold-out ones included. Days in the range without options are closed. */
  options: AvailabilityOption[];
  /** Only when nothing in the range is available: the nearest available dates before and/or after it. */
  nearest: string[];
};

export type ReserveRequest = { tenant: string; slug: string; optionId: string; participants: number };

export type ReserveResult = { ok: true; optionId: string } | { ok: false; reason: "justBooked"; alternatives: AvailabilityOption[] };

export interface AvailabilityService {
  getAvailability(query: AvailabilityQuery): Promise<AvailabilityResult>;
  /** Checks the option is still free when the traveller continues (the real API would place a hold). */
  reserve(request: ReserveRequest): Promise<ReserveResult>;
}
