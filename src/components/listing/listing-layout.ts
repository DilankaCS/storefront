/**
 * Listing layout rules, driven by tenant config:
 * - `data-ah-listing-filters` on the tenant wrapper: "sidebar" (default) | "top" (dropdowns above the results)
 * - `--ah-listing-columns` token: cards per row on wide screens (2 | 3 | 4)
 * Both filter UIs are in the page; these rules show the configured one, so the Customise panel can switch live.
 * Rendered as a hoisted, de-duplicated <style> (React `href` + `precedence`) by ListingView and ListingSkeleton,
 * so the layout never depends on a stale stylesheet. Mobile always uses the filter sheet, so rules start at lg.
 */
const top = '[data-ah-listing-filters="top"]';

export const listingLayoutCss = [
  '[data-ah-part="filter-bar"]{display:none}',
  "@media (min-width:1024px){",
  `${top} [data-ah-part="listing-layout"]{display:block}`,
  `${top} [data-ah-part="listing-filters"]{display:none}`,
  `${top} [data-ah-part="filter-bar"]{display:flex}`,
  "}",
  "@media (min-width:1280px){",
  '[data-ah-part="listing-grid"]{grid-template-columns:repeat(var(--ah-listing-columns),minmax(0,1fr))}',
  "}",
].join("");
