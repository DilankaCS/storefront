/**
 * Listing layout rules, driven by tenant config:
 * - `data-ah-listing-filters` on the tenant wrapper: "sidebar" (default) | "top" (dropdowns above the results)
 * - `--ah-listing-columns` token: cards per row on wide screens (2 | 3 | 4)
 * - Map: with filters in the column, the column holds a mini map that opens the map view and, while it is open,
 *   closes it ("Close"). So on wide screens the toolbar view toggle is only needed when filters are on top.
 *   On mobile (no column) the toolbar toggle is always the way in and out.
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
  // Filters in the column: the mini map is the map toggle, so the toolbar one is hidden
  `[data-ah-listing-filters="sidebar"] [data-ah-part="view-toggle"]{display:none}`,
  "}",
  "@media (min-width:1280px){",
  '[data-ah-part="listing-grid"]{grid-template-columns:repeat(var(--ah-listing-columns),minmax(0,1fr))}',
  "}",
].join("");

/**
 * De-duplication key for the <style>. It includes a hash of the rules, so when the rules change an open page
 * gets the new ones instead of keeping the old copy (React keeps the first <style> per href).
 */
export const listingLayoutHref = `ah-listing-layout-${[...listingLayoutCss]
  .reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 0)
  .toString(36)
  .replace("-", "n")}`;
