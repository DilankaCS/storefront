import { productService } from "@/data/services";
import type { DictKey } from "@/i18n/en";
import { createT } from "@/i18n/translate";
import { formatPrice, priceBasisKey, priceBasisShortKey } from "@/lib/format";
import { DURATION_BUCKETS, parseListingQuery, listingHref } from "@/lib/listing-query";
import Link from "next/link";
import { GlobeIcon, XIcon } from "@/components/icons";
import type { Product } from "@/data/types";
import type { ResolvedTenant } from "@/tenants/types";
import { ActiveFilters, type ActiveChip } from "./ActiveFilters";
import { EmptyState } from "./EmptyState";
import { FilterPanel, type FacetGroup } from "./FilterPanel";
import { ListingNavProvider } from "./ListingNavProvider";
import { PageIntro } from "@/components/PageIntro";
import { LoadMore } from "./LoadMore";
import { ProductCard } from "./ProductCard";
import { listingLayoutCss, listingLayoutHref } from "./listing-layout";
import { QuickPicks } from "./QuickPicks";
import { ResultsMap, type MapPin } from "./ResultsMap";
import { ResultsRegion } from "./ResultsRegion";
import { ResultsToolbar } from "./ResultsToolbar";
import { SearchBar } from "./SearchBar";

type RawSearchParams = Record<string, string | string[] | undefined>;

/** The map view shows every result at once (no infinite scroll). A real API should return light pin data instead. */
const MAP_LIMIT = 500;

/**
 * Activity listing / search results. Reads the URL, asks the ProductService,
 * and lays out: intro + search → [filters (+ mini map) | toolbar, chips, results grid or map, load more].
 */
export async function ListingView({
  tenant,
  searchParams,
}: {
  tenant: ResolvedTenant;
  searchParams: Promise<RawSearchParams>;
}) {
  const t = createT(tenant.dictionary, tenant.locale.locale);
  const { catalog } = tenant;
  const defaultSort = catalog.sortOptions[0] ?? "recommended";
  const parsed = parseListingQuery(await searchParams, catalog.sortOptions, catalog.categories);
  const mapOn = tenant.features.map;
  // view=map is ignored (grid) when the tenant has the map feature off
  const query = mapOn ? parsed : { ...parsed, view: "grid" as const };
  const isMap = query.view === "map";

  const [result, categories] = await Promise.all([
    productService.search({
      tenant: tenant.slug,
      type: "activity",
      text: query.q,
      categoryIds: query.category,
      durations: query.duration,
      sort: query.sort,
      // Infinite scroll: URL page = batches loaded, so fetch everything up to it in one go
      page: 1,
      pageSize: isMap ? MAP_LIMIT : catalog.pageSize * query.page,
    }),
    productService.getCategories(tenant.slug),
  ]);

  const categoryLabels = new Map(categories.map((c) => [c.id, c.label]));
  const shownCategories = catalog.categories.filter((id) => categoryLabels.has(id));

  const groups: FacetGroup[] = catalog.facets.map((facet) =>
    facet === "category"
      ? {
          key: "category",
          label: t("filters.category"),
          options: shownCategories.map((id) => ({
            value: id,
            label: categoryLabels.get(id) ?? id,
            count: result.facetCounts.category[id] ?? 0,
          })),
        }
      : {
          key: "duration",
          label: t("filters.duration"),
          options: DURATION_BUCKETS.map((bucket) => ({
            value: bucket,
            label: t(`duration.bucket.${bucket}` as DictKey),
            count: result.facetCounts.duration[bucket],
          })),
        },
  );

  const chips: ActiveChip[] = [
    ...(query.q ? [{ key: "q" as const, value: query.q, label: t("filters.searchChip", { q: query.q }) }] : []),
    ...query.category.map((id) => ({ key: "category" as const, value: id, label: categoryLabels.get(id) ?? id })),
    ...query.duration.map((d) => ({ key: "duration" as const, value: d, label: t(`duration.bucket.${d}` as DictKey) })),
  ];

  const loadedPages = Math.max(1, Math.ceil(result.items.length / catalog.pageSize));
  const basePath = `/${tenant.slug}/products`;
  const nextHref = listingHref(basePath, { ...query, page: loadedPages + 1 }, defaultSort);
  const mapHref = listingHref(basePath, { ...query, page: 1, view: "map" }, defaultSort);
  const gridHref = listingHref(basePath, { ...query, page: 1, view: "grid" }, defaultSort);
  const toPin = (p: Product): MapPin => ({
    id: p.id,
    lat: p.location.lat,
    lng: p.location.lng,
    title: p.title,
    location: p.location.name,
    price: formatPrice(p.price.amount, tenant.locale.locale, p.price.currency),
    isFrom: p.price.isFromPrice,
    basisShort: t(priceBasisShortKey[p.price.basis]),
    basisFull: t(priceBasisKey[p.price.basis]),
    href: `/${tenant.slug}/products/${p.slug}`,
    image: p.image,
  });
  const pins = mapOn ? result.items.map(toPin) : [];
  const primaryCategory = (ids: string[]) => {
    const id = shownCategories.find((c) => ids.includes(c));
    return id ? categoryLabels.get(id) : undefined;
  };

  return (
    <ListingNavProvider query={{ ...query, page: loadedPages }} basePath={basePath} defaultSort={defaultSort}>
      <PageIntro intro={tenant.pageIntro} title={t("listing.title")} subtitle={t("listing.subtitle")}>
        <SearchBar key={query.q} />
        <QuickPicks
          onMedia={tenant.pageIntro.layout === "media"}
          centered={tenant.pageIntro.align === "center"}
          options={shownCategories.slice(0, 5).map((id) => ({ value: id, label: categoryLabels.get(id) ?? id }))}
        />
      </PageIntro>

      <style href={listingLayoutHref} precedence="default">
        {listingLayoutCss}
      </style>
      <div data-ah-part="listing-layout" className="ah-container py-8 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-10">
        {/* Toolbar spans both columns, so the filter column (and its mini map) starts level with the results */}
        <div className="mb-4 lg:col-span-2">
          <ResultsToolbar total={result.total} groups={groups} sortOptions={catalog.sortOptions} map={mapOn} />
        </div>
        <aside data-ah-part="listing-filters" className="hidden lg:block" aria-label={t("filters.title")}>
          <div className="sticky top-24">
            {/* Mini map: opens the map view, and while the map view is open it is the way back ("Close").
                It is the only map toggle on wide screens with filters in the column (listing-layout.ts). */}
            {mapOn && (isMap || pins.length > 0) && (
              <Link
                href={isMap ? gridHref : mapHref}
                aria-label={isMap ? t("map.closeMap") : undefined}
                scroll={false}
                data-ah-part="mini-map"
                className="group relative mb-6 block overflow-hidden"
                style={{ borderRadius: "var(--ah-results-map-radius)" }}
              >
                <ResultsMap pins={pins} variant="mini" />
                <span className="absolute inset-0 grid place-items-center">
                  <span className="ah-btn ah-btn-secondary min-h-10 px-4 text-sm shadow-card group-hover:shadow-card-hover">
                    {isMap ? <XIcon size={18} /> : <GlobeIcon size={18} />}
                    {isMap ? t("map.close") : t("map.showOnMap")}
                  </span>
                </span>
              </Link>
            )}
            <h2 className="sr-only">{t("filters.title")}</h2>
            <FilterPanel groups={groups} idPrefix="side" />
          </div>
        </aside>

        <section aria-label={t("listing.resultsHeading")} className="flex min-w-0 flex-col gap-4">
          <ActiveFilters chips={chips} />

          <ResultsRegion>
            {result.items.length === 0 ? (
              <EmptyState chips={chips} />
            ) : isMap ? (
              <ResultsMap pins={pins} variant="full" />
            ) : (
              <ul id="ah-results-grid" data-ah-part="listing-grid" className="grid gap-6 sm:grid-cols-2">
                {result.items.map((product, i) => (
                  <li key={product.id}>
                    <ProductCard
                      product={product}
                      tenant={tenant}
                      categoryLabel={primaryCategory(product.categoryIds)}
                      t={t}
                      priority={i < 3}
                    />
                  </li>
                ))}
              </ul>
            )}
            {result.items.length > 0 && !isMap && (
              <LoadMore loaded={result.items.length} total={result.total} page={loadedPages} nextHref={nextHref} gridId="ah-results-grid" />
            )}
          </ResultsRegion>
        </section>
      </div>
    </ListingNavProvider>
  );
}
