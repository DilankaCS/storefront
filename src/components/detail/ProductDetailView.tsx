import Link from "next/link";
import type { ReactNode } from "react";
import { CheckIcon, ChevronLeftIcon, ClockIcon, MapPinIcon, StarIcon, XIcon } from "@/components/icons";
import { ProductCard } from "@/components/listing/ProductCard";
import { DEFAULT_BAND_ID, productTypes, type ProductTypeDefinition } from "@/data/product-types";
import type { CancellationPolicy, Category, ContentBlockKey, KeyFactKey, Product, ProductDetail } from "@/data/types";
import type { DictKey } from "@/i18n/en";
import type { T } from "@/i18n/translate";
import { formatDuration, formatNumber, formatPrice, priceBasisKey, priceBasisShortKey } from "@/lib/format";
import { openInMapsUrl } from "@/lib/maps";
import type { ResolvedTenant } from "@/tenants/types";
import type { ResolvedBooking } from "@/components/booking/AvailabilityProvider";
import { BookingArea } from "./BookingArea";
import type { BookingPrefill } from "./BookingArea";
import { Expandable } from "./Expandable";
import { Gallery } from "./Gallery";
import { LocationMap } from "./LocationMap";
import { SectionNav } from "./SectionNav";
import { StickySummary } from "./StickySummary";
import { ShareButton } from "./ShareButton";

/**
 * Product detail page (docs/ux/product-detail.md).
 * Blocks render in the order from tenant config (falling back to the product-type definition);
 * a block with no data renders nothing, and neither does its section link.
 * The booking CTA is not a block: it is always present (guardrail).
 */

type Ctx = {
  product: ProductDetail;
  tenant: ResolvedTenant;
  t: T;
  related: Product[];
  categoryLabels: Map<string, string>;
};

type RenderedBlock = { key: ContentBlockKey; id: string; nav?: DictKey; node: ReactNode };

const DESCRIPTION_CLAMP_CHARS = 420;
const ITINERARY_VISIBLE = 4;

/**
 * Participant groups, limits and questions for the booking widget. Products that don't define groups get
 * one group named by their product type ("Participants", "Travellers") with the type's limits.
 */
function resolveBooking(product: ProductDetail, typeDef: ProductTypeDefinition, t: T): ResolvedBooking {
  const fallback = typeDef.availability?.participants ?? { min: 1, max: 10, label: "availability.participants" as const };
  const setup = product.booking;
  return {
    bands: setup?.bands?.length ? setup.bands : [{ id: DEFAULT_BAND_ID, label: t(fallback.label), min: fallback.min }],
    minTotal: setup?.minTotal ?? fallback.min,
    maxTotal: setup?.maxTotal ?? fallback.max,
    questions: setup?.questions ?? [],
  };
}

export function cancellationSummary(policy: CancellationPolicy, t: T): string {
  return policy.kind === "free" && policy.hoursBefore
    ? t.plural("detail.cancellation.free", policy.hoursBefore)
    : t("detail.cancellation.nonRefundable");
}

function Block({ id, title, children, blockKey }: { id: string; title: string; children: ReactNode; blockKey: ContentBlockKey }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} data-ah="detail-block" data-ah-part={blockKey} className="scroll-mt-32 border-t lg:scroll-mt-[calc(4rem+var(--ah-detail-bar-h)+3.5rem)] border-line py-8">
      <h2 id={`${id}-title`} tabIndex={-1} className="mb-4 text-2xl focus-visible:outline-none">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Block registry: one renderer per block key. Returns null when there's no data. */
const blocks: Record<ContentBlockKey, (ctx: Ctx) => Omit<RenderedBlock, "key"> | null> = {
  highlights: ({ product }) =>
    product.highlights?.length
      ? {
          id: "highlights",
          nav: "detail.nav.overview",
          node: (
            <ul className="grid gap-3">
              {product.highlights.map((h) => (
                <li key={h} className="flex gap-3">
                  <CheckIcon size={20} className="mt-0.5 shrink-0 text-primary" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          ),
        }
      : null,

  description: ({ product, t }) => {
    if (!product.description) return null;
    const paragraphs = product.description.split(/\n\s*\n/);
    const text = (
      <div data-ah-clamp className="flex max-w-prose flex-col gap-4 leading-relaxed">
        {paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    );
    return {
      id: "description",
      nav: "detail.nav.overview",
      node:
        product.description.length > DESCRIPTION_CLAMP_CHARS ? (
          <Expandable moreLabel={t("detail.readMore")} lessLabel={t("detail.showLess")}>
            {text}
          </Expandable>
        ) : (
          text
        ),
    };
  },

  included: ({ product, t }) => {
    const yes = product.included ?? [];
    const no = product.excluded ?? [];
    if (!yes.length && !no.length) return null;
    const list = (items: string[], ok: boolean, label: DictKey) =>
      items.length > 0 && (
        <div>
          <h3 className="mb-3 text-base">{t(label)}</h3>
          <ul className="grid gap-2">
            {items.map((item) => (
              <li key={item} className="flex gap-3">
                {ok ? <CheckIcon size={20} className="mt-0.5 shrink-0 text-success" /> : <XIcon size={20} className="mt-0.5 shrink-0 text-muted" />}
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    return {
      id: "included",
      nav: "detail.nav.included",
      node: (
        <div className="grid gap-6 sm:grid-cols-2">
          {list(yes, true, "detail.included.yes")}
          {list(no, false, "detail.included.no")}
        </div>
      ),
    };
  },

  itinerary: ({ product, t }) => {
    const steps = product.itinerary ?? [];
    if (!steps.length) return null;
    const list = (
      <ol className="relative grid gap-5 border-l-2 border-line pl-6">
        {steps.map((s, i) => (
          <li key={`${s.title}-${i}`} data-ah-collapsible={i >= ITINERARY_VISIBLE ? "" : undefined} className="relative">
            <span aria-hidden="true" className="absolute -left-[calc(1.5rem+7px)] top-1.5 size-3 rounded-full border-2 border-primary bg-surface" />
            {s.time && <p className="text-sm font-semibold text-muted">{s.time}</p>}
            <p className="font-semibold text-heading">{s.title}</p>
            {s.description && <p className="mt-1 text-muted">{s.description}</p>}
          </li>
        ))}
      </ol>
    );
    return {
      id: "itinerary",
      nav: "detail.nav.itinerary",
      node:
        steps.length > ITINERARY_VISIBLE ? (
          <Expandable moreLabel={t("detail.itinerary.showAll", { count: steps.length })} lessLabel={t("detail.showLess")}>
            {list}
          </Expandable>
        ) : (
          list
        ),
    };
  },

  importantInfo: ({ product }) =>
    product.importantInfo?.length
      ? {
          id: "important-info",
          nav: "detail.nav.importantInfo",
          node: (
            <ul className="grid max-w-prose list-disc gap-2 pl-5 marker:text-muted">
              {product.importantInfo.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          ),
        }
      : null,

  meetingPoint: ({ product, tenant, t }) => {
    const mp = product.meetingPoint;
    if (!mp) return null;
    return {
      id: "meeting-point",
      nav: "detail.nav.meetingPoint",
      node: (
        <div className="grid gap-4">
          <div>
            <p className="font-semibold text-heading">{mp.name}</p>
            <p className="text-muted">{mp.address}</p>
            {mp.directions && <p className="mt-2 max-w-prose">{mp.directions}</p>}
            <a href={openInMapsUrl(mp.lat, mp.lng)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline">
              <MapPinIcon size={18} />
              {t("detail.map.open")}
              <span className="sr-only"> {t("detail.map.newTab")}</span>
            </a>
          </div>
          {tenant.features.map && <LocationMap lat={mp.lat} lng={mp.lng} label={mp.name} address={mp.address} t={t} />}
        </div>
      ),
    };
  },

  cancellation: ({ product, t }) => ({
    id: "cancellation",
    nav: "detail.nav.cancellation",
    node: (
      <div className="grid max-w-prose gap-2">
        <p className={`flex items-center gap-2 font-semibold ${product.cancellation.kind === "free" ? "text-success" : "text-heading"}`}>
          {product.cancellation.kind === "free" && <CheckIcon size={20} />}
          {cancellationSummary(product.cancellation, t)}
        </p>
        {product.cancellation.text && <p className="leading-relaxed">{product.cancellation.text}</p>}
      </div>
    ),
  }),

  operator: ({ product, t }) => {
    const op = product.operator;
    if (!op) return null;
    return {
      id: "operator",
      node: (
        <div className="grid gap-1">
          <p className="font-semibold text-heading">{op.name}</p>
          {op.phone && (
            <p>
              <span className="text-muted">{t("detail.operator.phone")}: </span>
              <a href={`tel:${op.phone.replace(/\s/g, "")}`} className="text-primary underline-offset-4 hover:underline">
                {op.phone}
              </a>
            </p>
          )}
          {op.email && (
            <p>
              <span className="text-muted">{t("detail.operator.email")}: </span>
              <a href={`mailto:${op.email}`} className="text-primary underline-offset-4 hover:underline">
                {op.email}
              </a>
            </p>
          )}
        </div>
      ),
    };
  },

  related: ({ related, tenant, t, categoryLabels }) =>
    related.length
      ? {
          id: "related",
          node: (
            <ul className="grid gap-6 sm:grid-cols-2">
              {related.map((p) => {
                const cat = tenant.catalog.categories.find((id) => p.categoryIds.includes(id));
                return (
                  <li key={p.id}>
                    <ProductCard product={p} tenant={tenant} categoryLabel={cat ? categoryLabels.get(cat) : undefined} t={t} />
                  </li>
                );
              })}
            </ul>
          ),
        }
      : null,
};

const blockTitle: Record<ContentBlockKey, DictKey> = {
  highlights: "detail.section.highlights",
  description: "detail.section.description",
  included: "detail.section.included",
  itinerary: "detail.section.itinerary",
  importantInfo: "detail.section.importantInfo",
  meetingPoint: "detail.section.meetingPoint",
  cancellation: "detail.section.cancellation",
  operator: "detail.section.operator",
  related: "detail.section.related",
};

function KeyFact({ fact, product, t }: { fact: KeyFactKey; product: ProductDetail; t: T }) {
  switch (fact) {
    case "duration":
      return (
        <li className="inline-flex items-center gap-1.5">
          <ClockIcon size={18} />
          <span className="sr-only">{t("detail.facts.duration")}: </span>
          {formatDuration(product.durationMinutes, t)}
        </li>
      );
    case "location":
      return (
        <li className="inline-flex items-center gap-1.5">
          <MapPinIcon size={18} />
          <span className="sr-only">{t("detail.facts.location")}: </span>
          {[product.location.name, product.location.country].join(", ")}
        </li>
      );
    case "cancellation":
      return product.cancellation.kind === "free" ? (
        <li className="inline-flex items-center gap-1.5 font-medium text-success">
          <CheckIcon size={18} />
          {cancellationSummary(product.cancellation, t)}
        </li>
      ) : null;
  }
}

export function ProductDetailView({
  product,
  tenant,
  t,
  related,
  categories,
  prefill,
}: {
  product: ProductDetail;
  tenant: ResolvedTenant;
  t: T;
  related: Product[];
  categories: Category[];
  prefill: BookingPrefill;
}) {
  const config = tenant.productDetail;
  const { slots } = config;
  const typeDef = productTypes[product.type];
  const categoryLabels = new Map(categories.map((c) => [c.id, c.label]));
  const ctx: Ctx = { product, tenant, t, related, categoryLabels };

  const rendered: RenderedBlock[] = config.blocks[product.type].flatMap((key) => {
    const block = blocks[key](ctx);
    return block ? [{ key, ...block }] : [];
  });

  // One section link per nav group (e.g. "Overview" points at highlights, or description if there are none).
  const navItems: { id: string; label: string }[] = [];
  const seen = new Set<DictKey>();
  for (const b of rendered) {
    if (!b.nav || seen.has(b.nav)) continue;
    seen.add(b.nav);
    navItems.push({ id: b.id, label: t(b.nav) });
  }
  const showNav = slots.sectionNav && navItems.length >= 2;

  const listingHref = `/${tenant.slug}/products`;
  const categoryId = tenant.catalog.categories.find((id) => product.categoryIds.includes(id));
  const categoryLabel = categoryId ? categoryLabels.get(categoryId) : undefined;
  const showRating = slots.rating && !!product.rating;
  const fromPrice = formatPrice(product.price.amount, tenant.locale.locale, product.price.currency);
  const fromBasis = t(priceBasisKey[product.price.basis]);

  return (
    <div
      data-ah="product-detail"
      data-ah-type={product.type}
      className="ah-container pb-12 pt-4"
      style={{
        // Desktop stack under the site header: the fixed summary card (its real height is measured by
        // <StickySummary>; this is the first-paint guess), then section links, then the booking card.
        ["--ah-detail-bar-h" as string]: "10rem",
        ["--ah-detail-sticky-top" as string]: "calc(4rem + var(--ah-detail-bar-h))",
      }}
    >
      {slots.breadcrumb && (
        <nav aria-label={t("detail.breadcrumb")} data-ah-part="breadcrumb" className="mb-4 text-sm">
          <Link href={listingHref} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary md:hidden">
            <ChevronLeftIcon size={18} />
            {t("detail.back")}
          </Link>
          <ol className="hidden flex-wrap items-center gap-2 text-muted md:flex">
            <li>
              <Link href={listingHref} className="hover:text-fg hover:underline">
                {t("nav.activities")}
              </Link>
            </li>
            {categoryId && categoryLabel && (
              <li className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                <Link href={`${listingHref}?category=${categoryId}`} className="hover:text-fg hover:underline">
                  {categoryLabel}
                </Link>
              </li>
            )}
            <li className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="truncate text-fg">
                {product.title}
              </span>
            </li>
          </ol>
        </nav>
      )}

      {/*
        Mobile: gallery → summary card → content (booking is the fixed bottom bar).
        Desktop: the summary card sits across the top and stays fixed under the header while the page scrolls;
        below it, gallery and content on the left and the sticky booking card on the right.
        The grid wrapper is `display: contents` on mobile so its children can interleave with the card.
      */}
      <div className="flex flex-col">
        <StickySummary>
          <section
            data-ah="product-summary"
            aria-labelledby="product-title"
            className="flex flex-col gap-3 border p-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-stretch lg:gap-x-8 lg:px-6"
            style={{
              background: "var(--ah-product-summary-bg)",
              borderColor: "var(--ah-product-summary-border)",
              borderRadius: "var(--ah-product-summary-radius)",
              boxShadow: "var(--ah-product-summary-shadow)",
            }}
          >
            <div data-ah-part="title-area" className="flex min-w-0 flex-col gap-2.5">
              <h1 id="product-title" className="text-3xl leading-tight">
                {product.title}
              </h1>
              {showRating && product.rating && (
                <p data-ah-part="rating" className="flex items-center gap-1.5">
                  <StarIcon size={18} className="text-warning" />
                  <span className="font-semibold" aria-hidden="true">
                    {product.rating.average.toFixed(1)}
                  </span>
                  <span className="text-muted" aria-hidden="true">
                    ({t.plural("detail.ratingCount", product.rating.count, { count: formatNumber(product.rating.count, tenant.locale.locale) })})
                  </span>
                  <span className="sr-only">
                    {t("card.ratingSr", { rating: product.rating.average.toFixed(1), count: formatNumber(product.rating.count, tenant.locale.locale) })}
                  </span>
                </p>
              )}
              <ul aria-label={t("detail.facts")} data-ah-part="facts" className="flex flex-wrap gap-x-5 gap-y-2 text-muted">
                {typeDef.keyFacts.map((f) => (
                  <KeyFact key={f} fact={f} product={product} t={t} />
                ))}
              </ul>
            </div>

            {/* Right column: price on top, Share under it. On mobile the column dissolves (display: contents)
                so the price can lead the card and Share can follow the facts. */}
            <div className="contents lg:flex lg:h-full lg:flex-col lg:items-end lg:justify-between lg:gap-4">

            {/* From-price: one line, top right ("From €210/p"). On mobile it leads the card, right-aligned.
                The booking card itself shows only the real total. */}
            <p data-ah-part="from-price" className="order-first self-end whitespace-nowrap leading-none lg:order-none lg:pt-1.5">
              {product.price.isFromPrice && <span className="text-sm text-muted">{t("detail.priceFrom")} </span>}
              <span className="text-2xl font-bold text-price">{fromPrice}</span>
              <span aria-hidden="true" className="text-muted">
                {t(priceBasisShortKey[product.price.basis])}
              </span>
              <span className="sr-only"> {fromBasis}</span>
            </p>
              {slots.share && (
                <div className="self-start lg:self-end">
                  <ShareButton title={product.title} />
                </div>
              )}
            </div>
          </section>
        </StickySummary>

        <div className="contents lg:order-2 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="order-1 min-w-0 lg:order-none lg:col-start-1 lg:row-start-1">
            <Gallery photos={product.gallery} layout={config.gallery} />
          </div>

          <div className="order-3 mt-6 min-w-0 lg:order-none lg:col-start-1 lg:row-start-2">
            {showNav && <SectionNav items={navItems} />}
            {rendered.map((b) => (
              <Block key={b.key} id={b.id} blockKey={b.key} title={t(blockTitle[b.key])}>
                {b.node}
              </Block>
            ))}
          </div>

        <BookingArea
          placement={config.booking}
          summary={{
            product: { tenant: tenant.slug, slug: product.slug, price: { amount: product.price.amount, currency: product.price.currency, basis: product.price.basis } },
            availability: typeDef.availability,
            availabilityConfig: tenant.availability,
            ctaLabel: t(!tenant.features.basket ? "detail.cta.bookNow" : prefill.edit && !prefill.addAgain ? "detail.cta.updateBasket" : "detail.cta.addToBasket"),
            booking: resolveBooking(product, typeDef, t),
            price: {
              isFrom: product.price.isFromPrice,
              amount: formatPrice(product.price.amount, tenant.locale.locale, product.price.currency),
              basis: t(priceBasisKey[product.price.basis]),
            },
            bookable: product.bookable,
            relatedId: rendered.some((b) => b.key === "related") ? "related" : undefined,
            prefill,
          }}
        />
        </div>
      </div>
    </div>
  );
}
