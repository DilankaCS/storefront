import type { ContentBlockKey, ProductTypeKey, SortKey } from "@/data/types";
import type { DictKey, Dictionary } from "@/i18n/en";
import type { DeepPartial } from "@/lib/deep-merge";
import type { ComponentTokens, Theme } from "@/theme/theme";

export type NavItem = {
  /** Dictionary key for the label (preferred), or a literal label. */
  labelKey?: DictKey;
  label?: string;
  /** Path inside the tenant storefront (e.g. "/products") or an absolute https:// URL. */
  href: string;
};

export type FacetKey = "category" | "duration";

/** Page intro (hero) layout: photo with overlay, plain surface, or soft brand tint. */
export type PageIntroLayout = "media" | "plain" | "tinted";
/** Page intro content alignment. */
export type PageIntroAlign = "center" | "start";

/** Which parts of the product card are shown. Price, title and image are always shown (UX guardrail). */
export type ProductCardSlots = {
  location: boolean;
  duration: boolean;
  description: boolean;
  rating: boolean;
  categoryBadge: boolean;
  freeCancellation: boolean;
  availability: boolean;
};

/** Listing filters: left sidebar, or a full-width band above the results (wide screens; mobile always uses the sheet). */
export type ListingFiltersPosition = "sidebar" | "top";

/** Where a card element sits: one of the photo corners, or in the text area ("body"). */
export type CardImageCorner = "image-top-left" | "image-top-right" | "image-bottom-left" | "image-bottom-right";
export type CardPlacement = CardImageCorner | "body";
/** Placement of the movable card elements. Several elements in one corner stack instead of overlapping. */
export type ProductCardPlacement = {
  price: CardPlacement;
  category: CardPlacement;
  rating: CardPlacement;
};

/** Product detail gallery on wide screens. Mobile is always a swipeable strip. */
export type GalleryLayout = "mosaic" | "single-hero";
/** Booking card on wide screens: sticks while scrolling, or scrolls with the page. Mobile is always bottom bar + sheet. */
export type BookingPlacement = "sticky-sidebar" | "sidebar";
/** Optional parts of the product detail page. The price, CTA and cancellation summary are always shown (guardrail). */
export type ProductDetailSlots = {
  sectionNav: boolean;
  share: boolean;
  rating: boolean;
  breadcrumb: boolean;
};
export type ProductDetailConfig = {
  gallery: GalleryLayout;
  booking: BookingPlacement;
  /** Content block order per product type. */
  blocks: Record<ProductTypeKey, ContentBlockKey[]>;
  slots: ProductDetailSlots;
  relatedCount: number;
};

/** Availability step of the booking widget (docs/ux/availability.md). */
export type AvailabilityConfig = {
  /** Months side by side in the desktop date panel. Mobile always shows one. */
  monthsDesktop: 1 | 2;
  /** Show the calendar key (available / sold out / not checked yet). */
  legend: boolean;
  /** Show low "3 left" counts on slots and departures (only ever when the number is real). */
  remaining: boolean;
};

/** Basket page (docs/ux/basket.md). Price, cancellation terms, hold time and the total can never be hidden (guardrail). */
export type BasketSummaryPlacement = "side" | "below";
export type BasketThumbnail = "square" | "wide" | "none";
export type BasketSlots = {
  /** Booking answers on each line ("Pick-up: Hotel"). */
  answers: boolean;
  /** "Price details": people × price per group. */
  priceBreakdown: boolean;
  /** "You won’t be charged yet" under the checkout button. */
  trustNote: boolean;
};
export type BasketConfig = {
  /** Summary card beside the items (wide screens) or under them. Mobile always shows it under the items. */
  summary: BasketSummaryPlacement;
  thumbnail: BasketThumbnail;
  slots: BasketSlots;
};

/** Steps of the booking journey, in order (docs/ux/booking-steps.md). Labels: dictionary keys `steps.<id>`. */
export type BookingStepId = "basket" | "details" | "participants" | "review" | "confirmation";

/**
 * Everything a tenant can configure. Only `slug`, `name`, `identity` and `locale` are required;
 * everything else falls back to AdventureHub defaults.
 */
export type TenantConfig = {
  slug: string;
  name: string;
  identity: {
    logoText: string;
    /** Optional image logo in /public (e.g. "/tenants/farout/logo.svg"). */
    logoSrc?: string;
    /** Tenant's own website, if they have one. Shows the "Back to …" link. */
    website?: { url: string; label: string };
    /** Brand photo for page intros (used when pageIntro layout is "media"). */
    heroImage?: { src: string; alt: string };
  };
  /**
   * `country`: ISO 3166 code for the default phone country code at checkout (e.g. "NO").
   * Missing → taken from the region in `locale` ("en-GB" → "GB").
   */
  locale: { lang: string; locale: string; currency: string; country?: string };
  theme?: DeepPartial<Theme>;
  components?: {
    [K in keyof ComponentTokens]?: { tokens?: Partial<ComponentTokens[K]> };
  } & {
    productCard?: { slots?: Partial<ProductCardSlots>; placement?: Partial<ProductCardPlacement> };
    pageIntro?: { variants?: { layout?: PageIntroLayout; align?: PageIntroAlign } };
    listing?: { variants?: { filters?: ListingFiltersPosition } };
    productDetail?: {
      variants?: { gallery?: GalleryLayout; booking?: BookingPlacement };
      /** Block order per product type; blocks left out are hidden. */
      blocks?: Partial<Record<ProductTypeKey, ContentBlockKey[]>>;
      slots?: Partial<ProductDetailSlots>;
      relatedCount?: number;
    };
    availability?: { monthsDesktop?: 1 | 2; slots?: { legend?: boolean; remaining?: boolean } };
    basket?: { variants?: { summary?: BasketSummaryPlacement; thumbnail?: BasketThumbnail }; slots?: Partial<BasketSlots> };
  };
  /** Booking journey shown as progress on the basket and checkout. Leave a step out to skip it. */
  bookingFlow?: { steps?: BookingStepId[] };
  navigation?: {
    header?: NavItem[];
    footer?: NavItem[];
  };
  catalog?: {
    /** Category ids to show, in this order. */
    categories?: string[];
    facets?: FacetKey[];
    sortOptions?: SortKey[];
    pageSize?: number;
  };
  content?: {
    dictionary?: Partial<Dictionary>;
  };
  features?: {
    basket?: boolean;
    reviews?: boolean;
    /** Maps: the detail page location map, and the listing mini map and map view. */
    map?: boolean;
    /** Promo code field in the basket (one code per basket). Default off. */
    promoCodes?: boolean;
    /** Optional, unticked marketing sign-up at checkout (consent is stored by AdventureHub). Default on. */
    marketingConsent?: boolean;
    /** Travellers can cancel online in Manage booking (within each item's policy). Off: they're told to contact the tenant. Default on. */
    selfServiceCancellation?: boolean;
  };
  /** How travellers reach the tenant (Manage booking, help texts). Both optional. */
  contact?: { email?: string; phone?: string };
};

/** A tenant config with every default applied — what components receive. */
export type ResolvedTenant = {
  slug: string;
  name: string;
  identity: TenantConfig["identity"];
  locale: TenantConfig["locale"] & { country: string };
  theme: Theme;
  componentTokens: ComponentTokens;
  cardSlots: ProductCardSlots;
  cardPlacement: ProductCardPlacement;
  listingLayout: { filters: ListingFiltersPosition };
  pageIntro: { layout: PageIntroLayout; align: PageIntroAlign; image?: { src: string; alt: string } };
  navigation: { header: NavItem[]; footer: NavItem[] };
  catalog: { categories: string[]; facets: FacetKey[]; sortOptions: SortKey[]; pageSize: number };
  dictionary: Dictionary;
  productDetail: ProductDetailConfig;
  availability: AvailabilityConfig;
  basket: BasketConfig;
  bookingFlow: { steps: BookingStepId[] };
  features: { basket: boolean; reviews: boolean; map: boolean; promoCodes: boolean; marketingConsent: boolean; selfServiceCancellation: boolean };
  contact: { email?: string; phone?: string };
};
