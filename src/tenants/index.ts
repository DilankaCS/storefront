import { productTypes } from "@/data/product-types";
import type { ContentBlockKey, ProductTypeKey } from "@/data/types";
import { en } from "@/i18n/en";
import { deepMerge } from "@/lib/deep-merge";
import { defaultComponentTokens, defaultTheme, type ComponentTokens } from "@/theme/theme";
import { booknordics } from "./booknordics";
import { demoAlt } from "./demo-alt";
import { farout } from "./farout";
import type { ProductCardPlacement, ProductCardSlots, ProductDetailSlots, ResolvedTenant, TenantConfig } from "./types";

const registry: Record<string, TenantConfig> = {
  [booknordics.slug]: booknordics,
  [farout.slug]: farout,
  [demoAlt.slug]: demoAlt,
};

export const tenantSlugs = Object.keys(registry);
export const tenantOptions = Object.values(registry).map((t) => ({ slug: t.slug, name: t.name }));

const defaultCardSlots: ProductCardSlots = {
  location: true,
  duration: true,
  description: true,
  rating: true,
  categoryBadge: true,
  freeCancellation: true,
  availability: true,
};

const defaultCardPlacement: ProductCardPlacement = {
  price: "image-top-left",
  category: "image-bottom-left",
  rating: "body",
};

const defaultDetailSlots: ProductDetailSlots = { sectionNav: true, share: true, rating: true, breadcrumb: true };

function resolve(config: TenantConfig): ResolvedTenant {
  const componentTokens = { ...defaultComponentTokens } as ComponentTokens;
  for (const key of Object.keys(defaultComponentTokens) as (keyof ComponentTokens)[]) {
    const overrides = config.components?.[key]?.tokens;
    if (overrides) Object.assign(componentTokens, { [key]: { ...defaultComponentTokens[key], ...overrides } });
  }

  const features = { basket: true, reviews: true, map: true, promoCodes: false, marketingConsent: true, selfServiceCancellation: true, ...config.features };
  const detail = config.components?.productDetail;
  const typeKeys = Object.keys(productTypes) as ProductTypeKey[];

  // A "media" intro needs a photo; without one it falls back to "plain".
  const heroImage = config.identity.heroImage;
  const requestedLayout = config.components?.pageIntro?.variants?.layout ?? (heroImage ? "media" : "plain");
  const introLayout = requestedLayout === "media" && !heroImage ? "plain" : requestedLayout;

  return {
    slug: config.slug,
    name: config.name,
    identity: config.identity,
    locale: { ...config.locale, country: (config.locale.country ?? config.locale.locale.split("-")[1] ?? "GB").toUpperCase() },
    theme: deepMerge(defaultTheme, config.theme),
    componentTokens,
    cardSlots: {
      ...defaultCardSlots,
      ...config.components?.productCard?.slots,
      // The rating slot can only show when the reviews feature is on.
      rating: features.reviews && (config.components?.productCard?.slots?.rating ?? defaultCardSlots.rating),
    },
    listingLayout: { filters: config.components?.listing?.variants?.filters ?? "sidebar" },
    cardPlacement: { ...defaultCardPlacement, ...config.components?.productCard?.placement },
    pageIntro: {
      layout: introLayout,
      align: config.components?.pageIntro?.variants?.align ?? "center",
      image: introLayout === "media" ? heroImage : undefined,
    },
    navigation: {
      header: config.navigation?.header ?? [{ labelKey: "nav.activities", href: "/products" }],
      footer: config.navigation?.footer ?? [
        { labelKey: "nav.manageBooking", href: "/manage" },
        { labelKey: "footer.terms", href: "#" },
        { labelKey: "footer.privacy", href: "#" },
      ],
    },
    catalog: {
      categories: config.catalog?.categories ?? [],
      facets: config.catalog?.facets ?? ["category", "duration"],
      sortOptions: config.catalog?.sortOptions ?? ["recommended", "price-asc", "price-desc", "rating", "duration-asc"],
      pageSize: config.catalog?.pageSize ?? 12,
    },
    productDetail: {
      gallery: detail?.variants?.gallery ?? "mosaic",
      booking: detail?.variants?.booking ?? "sticky-sidebar",
      blocks: Object.fromEntries(typeKeys.map((k) => [k, detail?.blocks?.[k] ?? productTypes[k].blocks])) as Record<ProductTypeKey, ContentBlockKey[]>,
      slots: {
        ...defaultDetailSlots,
        ...detail?.slots,
        // Rating can only show when the reviews feature is on.
        rating: features.reviews && (detail?.slots?.rating ?? true),
      },
      relatedCount: detail?.relatedCount ?? 4,
    },
    availability: {
      monthsDesktop: config.components?.availability?.monthsDesktop ?? 2,
      legend: config.components?.availability?.slots?.legend ?? true,
      remaining: config.components?.availability?.slots?.remaining ?? true,
    },
    basket: {
      summary: config.components?.basket?.variants?.summary ?? "side",
      thumbnail: config.components?.basket?.variants?.thumbnail ?? "square",
      slots: { answers: true, priceBreakdown: true, trustNote: true, ...config.components?.basket?.slots },
    },
    bookingFlow: {
      // No basket feature → no basket step.
      steps: (config.bookingFlow?.steps ?? ["basket", "details", "review", "confirmation"]).filter((s) => s !== "basket" || features.basket),
    },
    contact: config.contact ?? {},
    dictionary: { ...en, ...config.content?.dictionary },
    features,
  };
}

/**
 * SEAM 1 — tenant config source (see docs/HANDOFF.md).
 * Today: local files in src/tenants. Later: fetch from AdventureHub and validate.
 */
export async function getTenantConfig(slug: string): Promise<ResolvedTenant | null> {
  const config = registry[slug];
  return config ? resolve(config) : null;
}
