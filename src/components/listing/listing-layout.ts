/**
 * Listing layout rules, driven by tenant config:
 * - `data-ah-listing-filters` on the tenant wrapper: "sidebar" (default) | "top" (dropdowns above the results)
 * - `--ah-listing-columns` token: cards per row on wide screens (2 | 3 | 4)
 * - Map: with filters in the column, the column holds a mini map, so the "Map view" button (next to the filter
 *   dropdowns) is only needed when filters are on top, and on mobile. "Grid view" (the way back) always shows.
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
  `[data-ah-listing-filters="sidebar"] [data-ah-view-target="map"]{display:none}`,
  // Filters in the column: "Grid view" sits on the right, next to Sort
  `[data-ah-listing-filters="sidebar"] [data-ah-view-target="grid"]{margin-left:auto}`,
  `[data-ah-listing-filters="sidebar"] [data-ah-view-target="grid"] ~ [data-ah-part="toolbar-end"]{margin-left:0}`,
  "}",
  "@media (min-width:1280px){",
  '[data-ah-part="listing-grid"]{grid-template-columns:repeat(var(--ah-listing-columns),minmax(0,1fr))}',
  "}",
].join("");
