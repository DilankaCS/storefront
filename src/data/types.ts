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

/* ---------------------------------------------------------------- Basket (docs/ux/basket.md) */

/** What the booking widget sends: the option picked, people per participant group, and question answers. */
export type BasketLineRequest = {
  slug: string;
  optionId: string;
  /** People per participant group id. */
  counts: Record<string, number>;
  /** Answer id per question id. */
  answers: Record<string, string>;
};

/** "unavailable" and "datePassed" can only happen after a hold ends and the line is checked again. */
export type BasketLineStatus = "held" | "unavailable" | "datePassed";

/**
 * One line in the basket: a priced snapshot of the traveller's selection, held until `holdUntil`.
 * Everything the basket shows is in the line, so it renders without fetching the product again.
 */
export type BasketLine = {
  id: string;
  request: BasketLineRequest;
  product: { slug: string; type: ProductTypeKey; title: string; image: { src: string; alt: string }; location: string };
  /** Day + start time or rate (slots), or first and last day (departures). Local to the product. */
  when: { date: string; start?: string; label?: string; end?: string; nights?: number };
  /** Groups with at least one person. `unitPrice` is the per-person price for per-person products, else null. */
  people: { bandId: string; label: string; count: number; unitPrice: number | null }[];
  answers: { questionId: string; question: string; answer: string }[];
  /** `total` covers everyone on the line. `unit` is the option's own price (per person, group or booking). */
  price: { total: number; unit: number; currency: string; basis: PriceBasis };
  /** Set when the price changed after a hold ended (shown struck through). */
  previousTotal?: number;
  cancellation: CancellationPolicy;
  /** ISO timestamp. While it's in the future, price and place are guaranteed. */
  holdUntil: string;
  status: BasketLineStatus;
};

export type AddLineResult = { ok: true; line: BasketLine } | { ok: false; reason: "invalid" | "unavailable" };

/** A promo code applies to the whole basket. Only one at a time. */
export type AppliedPromo = { code: string; percentOff: number };
export type PromoResult = { ok: true; promo: AppliedPromo } | { ok: false };

/**
 * Pricing, holds and promo checks (owned by AdventureHub). The list of lines itself is kept in the browser
 * for now (components/basket/basket-store.ts); a real API may keep it server-side instead.
 */
export interface BasketService {
  /** Prices the selection and holds the place (AH: "add to basket"). Same-shape line for edits. */
  addLine(tenant: string, request: BasketLineRequest): Promise<AddLineResult>;
  /** After a hold ended: check again. Still free → held again; otherwise unavailable / date passed. */
  recheckLine(tenant: string, line: BasketLine): Promise<BasketLine>;
  /** "Keep holding": a new hold from now. An already-ended hold is re-checked instead. */
  extendHold(tenant: string, line: BasketLine): Promise<BasketLine>;
  checkPromo(tenant: string, code: string): Promise<PromoResult>;
}

/* ---------------------------------------------------------------- Manage booking (docs/ux/manage-booking.md) */

export type BookingCustomer = { firstName: string; lastName: string; email: string; country: string; phone: string };

/** A cancelled booking: when, how much was refunded, and the cancellation reference. */
export type BookingCancellation = { cancelledAt: string; refund: number; ref: string };

/**
 * A booking as Manage booking sees it: what was booked (the same line shape as the basket) and, if it was
 * cancelled, the cancellation. Cancelling is all or nothing (kept simple for now). Status is derived in the UI.
 */
export type ManagedBooking = {
  ref: string;
  /** ISO timestamp. */
  createdAt: string;
  lines: BasketLine[];
  promo: AppliedPromo | null;
  totals: { count: number; subtotal: number; discount: number; total: number };
  customer: BookingCustomer;
  cancellation: BookingCancellation | null;
};

/** Finding and (next round) cancelling bookings. Owned by AdventureHub (seam 5, docs/HANDOFF.md). */
export interface BookingService {
  /** The traveller's bookings, newest first is the UI's job. (Who the traveller is = auth, out of scope: KNOWN_GAPS.) */
  list(tenant: string): Promise<ManagedBooking[]>;
  /** One booking by reference; null when unknown. */
  get(tenant: string, ref: string): Promise<ManagedBooking | null>;
}
