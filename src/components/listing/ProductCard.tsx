import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ClockIcon, MapPinIcon, StarIcon } from "@/components/icons";
import type { Product } from "@/data/types";
import type { T } from "@/i18n/translate";
import { formatDuration, formatNumber, formatPrice, priceBasisKey, priceBasisShortKey } from "@/lib/format";
import type { CardImageCorner, CardPlacement, ProductCardPlacement, ResolvedTenant } from "@/tenants/types";

/**
 * Product card (UX_GUIDELINES §4.2).
 * - Look: --ah-product-card-* tokens.
 * - Which parts show: `tenant.cardSlots`. Price, title and image always show (guardrail).
 * - Where price, category and rating sit: `tenant.cardPlacement` — a photo corner or the text body.
 *   Several items in one corner stack instead of overlapping.
 * Corner tags are drawn on an overlay placed AFTER the text in the DOM, so screen readers
 * always hear title → facts → price, wherever the price is shown.
 */

/**
 * Demo tools on: every movable item is rendered in every position, and CSS (globals.css, "card placement")
 * shows only the one chosen on the tenant wrapper (data-ah-card-*), so the Customise panel can move them live.
 * Demo tools off: only the configured position is rendered.
 */
const livePlacement = process.env.NEXT_PUBLIC_DEMO_TOOLS !== "false";

const POSITIONS: CardPlacement[] = ["image-top-left", "image-top-right", "image-bottom-left", "image-bottom-right", "body"];
/**
 * The show/hide rules for live placement. Rendered as an inline <style> by the tenant layout (not in globals.css),
 * so a stale stylesheet in dev can never show every position at once.
 */
export const livePlacementCss = (["price", "category", "rating"] as const)
  .flatMap((item) =>
    POSITIONS.map((pos) => `[data-ah-card-${item}="${pos}"] [data-ah-at-${item}]:not([data-ah-at-${item}="${pos}"]){display:none}`),
  )
  .join("");

const CORNERS: Record<CardImageCorner, string> = {
  "image-top-left": "left-3 top-3 items-start",
  "image-top-right": "right-3 top-3 items-end",
  "image-bottom-left": "bottom-3 left-3 items-start",
  "image-bottom-right": "bottom-3 right-3 items-end",
};

export function ProductCard({
  product,
  tenant,
  categoryLabel,
  t,
  priority = false,
}: {
  product: Product;
  tenant: ResolvedTenant;
  categoryLabel?: string;
  t: T;
  priority?: boolean;
}) {
  const slots = tenant.cardSlots;
  const place = tenant.cardPlacement;
  const href = `/${tenant.slug}/products/${product.slug}`;
  const { locale } = tenant.locale;

  const amount = formatPrice(product.price.amount, locale, product.price.currency);
  const showCategory = slots.categoryBadge && !!categoryLabel;
  const showRating = slots.rating && !!product.rating;
  const ratingValue = product.rating?.average.toFixed(1) ?? "";
  const ratingSr = product.rating
    ? t("card.ratingSr", { rating: ratingValue, count: formatNumber(product.rating.count, locale) })
    : "";

  // ---- Corner (on-photo) versions ----
  // Should `item` be rendered at `pos`? (+ the hook CSS uses to show/hide it)
  const at = (item: keyof ProductCardPlacement, pos: CardPlacement) => livePlacement || place[item] === pos;
  const hook = (item: keyof ProductCardPlacement, pos: CardPlacement) => ({ [`data-ah-at-${item}`]: pos });

  const corner: Record<CardImageCorner, ReactNode[]> = {
    "image-top-left": [],
    "image-top-right": [],
    "image-bottom-left": [],
    "image-bottom-right": [],
  };
  for (const c of Object.keys(corner) as CardImageCorner[]) {
    if (at("price", c)) corner[c].push(
      // Solid surface behind the price keeps AA contrast on any photo
      <p
        key="price"
        {...hook("price", c)}
        data-ah-part="price"
        className="flex items-baseline gap-1 whitespace-nowrap rounded-control bg-surface px-2.5 py-1 leading-tight shadow-card"
      >
        {product.price.isFromPrice && <span className="text-xs text-muted">{t("price.from")}</span>}
        <span className="text-base font-bold text-price">{amount}</span>
        <span aria-hidden="true" className="-ml-1 text-xs text-muted">
          {t(priceBasisShortKey[product.price.basis])}
        </span>
        <span className="sr-only"> {t(priceBasisKey[product.price.basis])}</span>
      </p>,
    );
    if (showCategory && at("category", c)) corner[c].push(
      <span key="category" {...hook("category", c)} data-ah-part="badge" className="rounded-badge bg-badge px-2.5 py-1 text-xs font-semibold text-on-badge shadow-card">
        {categoryLabel}
      </span>,
    );
    if (showRating && at("rating", c)) corner[c].push(
      <span key="rating" {...hook("rating", c)} data-ah-part="rating" className="inline-flex items-center gap-1 rounded-badge bg-badge px-2.5 py-1 text-xs font-semibold text-on-badge shadow-card">
        <StarIcon size={14} className="text-warning" />
        <span aria-hidden="true">{ratingValue}</span>
        <span className="sr-only">{ratingSr}</span>
      </span>,
    );
  }
  const usedCorners = (Object.keys(corner) as CardImageCorner[]).filter((c) => corner[c].length > 0);

  return (
    <article
      data-ah="product-card"
      data-ah-variant={`price-${place.price} category-${place.category} rating-${place.rating}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-card border border-card-line bg-card shadow-card transition-shadow duration-200 hover:shadow-card-hover has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus"
    >
      <div
        data-ah-part="image"
        className="relative overflow-hidden bg-surface-muted"
        style={{
          aspectRatio: "var(--ah-product-card-image-ratio)",
          margin: "var(--ah-product-card-image-inset) var(--ah-product-card-image-inset) 0",
          borderRadius: "var(--ah-product-card-image-radius)",
        }}
      >
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          unoptimized
          priority={priority}
          sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Inner edge over the photo so it looks set into the card surface */}
        <div
          aria-hidden="true"
          data-ah-part="image-edge"
          className="pointer-events-none absolute inset-0"
          style={{ boxShadow: "var(--ah-product-card-image-edge)", borderRadius: "inherit" }}
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-[calc(1rem*var(--ah-density))]">
        {showCategory && at("category", "body") && (
          <p {...hook("category", "body")} data-ah-part="badge" className="text-xs font-semibold uppercase tracking-wide text-muted">
            {categoryLabel}
          </p>
        )}

        {(slots.location || slots.duration) && (
          <ul data-ah-part="facts" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {slots.location && (
              <li className="inline-flex items-center gap-1">
                <MapPinIcon size={16} />
                <span className="sr-only">{t("card.location")}: </span>
                {product.location.name}, {product.location.country}
              </li>
            )}
            {slots.duration && (
              <li className="inline-flex items-center gap-1">
                <ClockIcon size={16} />
                <span className="sr-only">{t("card.duration")}: </span>
                {formatDuration(product.durationMinutes, t)}
              </li>
            )}
          </ul>
        )}

        <h3 className="text-lg leading-snug text-card-title">
          {/* Stretched link: the whole card is clickable, but the accessible name is just the title */}
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {product.title}
          </Link>
        </h3>

        {slots.description && (
          <p data-ah-part="description" className="line-clamp-2 text-sm text-muted">
            {product.shortDescription}
          </p>
        )}

        {showRating && at("rating", "body") && product.rating && (
          <p {...hook("rating", "body")} data-ah-part="rating" className="flex items-center gap-1 text-sm">
            <StarIcon size={16} className="text-warning" />
            <span aria-hidden="true" className="font-semibold">
              {ratingValue}
            </span>
            <span aria-hidden="true" className="text-muted">
              ({formatNumber(product.rating.count, locale)})
            </span>
            <span className="sr-only">{ratingSr}</span>
          </p>
        )}

        {((slots.freeCancellation && product.freeCancellation) || (slots.availability && product.availability === "limited")) && (
          <ul data-ah-part="badges" className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-medium">
            {slots.freeCancellation && product.freeCancellation && <li className="text-success">✓ {t("card.freeCancellation")}</li>}
            {slots.availability && product.availability === "limited" && <li className="text-warning">{t("card.limited")}</li>}
          </ul>
        )}

        <div data-ah-part="cta" className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
          {at("price", "body") && (
            <p {...hook("price", "body")} data-ah-part="price" className="min-w-0 leading-tight">
              {product.price.isFromPrice && <span className="block text-xs text-muted">{t("price.from")}</span>}
              <span className="block whitespace-nowrap text-xl font-bold text-price">{amount}</span>
              <span className="block text-sm text-muted">{t(priceBasisKey[product.price.basis])}</span>
            </p>
          )}
          <span aria-hidden="true" className="ml-auto shrink-0 whitespace-nowrap text-sm font-semibold text-primary group-hover:underline">
            {t("card.viewDetails")} →
          </span>
        </div>
      </div>

      {/* Overlay matching the photo's box; holds the corner tags (after the text in reading order) */}
      {usedCorners.length > 0 && (
        <div
          data-ah-part="image-overlay"
          className="pointer-events-none absolute"
          style={{
            top: "var(--ah-product-card-image-inset)",
            left: "var(--ah-product-card-image-inset)",
            right: "var(--ah-product-card-image-inset)",
            aspectRatio: "var(--ah-product-card-image-ratio)",
          }}
        >
          {usedCorners.map((c) => (
            <div key={c} className={`absolute flex flex-col gap-1.5 ${CORNERS[c]}`}>
              {corner[c]}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
