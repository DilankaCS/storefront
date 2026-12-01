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
  locale: { lang: string; locale: string; currency: string };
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
  };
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
  };
};

/** A tenant config with every default applied — what components receive. */
export type ResolvedTenant = {
  slug: string;
  name: string;
  identity: TenantConfig["identity"];
  locale: TenantConfig["locale"];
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
  features: { basket: boolean; reviews: boolean; map: boolean };
};
