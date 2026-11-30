import { productService } from "@/data/services";
import type { DictKey } from "@/i18n/en";
import { createT } from "@/i18n/translate";
import { DURATION_BUCKETS, parseListingQuery, listingHref } from "@/lib/listing-query";
import type { ResolvedTenant } from "@/tenants/types";
import { ActiveFilters, type ActiveChip } from "./ActiveFilters";
import { EmptyState } from "./EmptyState";
import { FilterPanel, type FacetGroup } from "./FilterPanel";
import { ListingNavProvider } from "./ListingNavProvider";
import { PageIntro } from "@/components/PageIntro";
import { LoadMore } from "./LoadMore";
import { ProductCard } from "./ProductCard";
import { listingLayoutCss } from "./listing-layout";
import { QuickPicks } from "./QuickPicks";
import { ResultsRegion } from "./ResultsRegion";
import { ResultsToolbar } from "./ResultsToolbar";
import { SearchBar } from "./SearchBar";

type RawSearchParams = Record<string, string | string[] | undefined>;

/**
 * Activity listing / search results. Reads the URL, asks the ProductService,
 * and lays out: intro + search → [filters | toolbar, chips, results, pagination].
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
  const query = parseListingQuery(await searchParams, catalog.sortOptions, catalog.categories);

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
      pageSize: catalog.pageSize * query.page,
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

      <style href="ah-listing-layout" precedence="default">
        {listingLayoutCss}
      </style>
      <div data-ah-part="listing-layout" className="ah-container py-8 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
        <aside data-ah-part="listing-filters" className="hidden lg:block" aria-label={t("filters.title")}>
          <div className="sticky top-24">
            <h2 className="sr-only">{t("filters.title")}</h2>
            <FilterPanel groups={groups} idPrefix="side" />
          </div>
        </aside>

        <section aria-label={t("listing.resultsHeading")} className="flex min-w-0 flex-col gap-4">
          <ResultsToolbar total={result.total} groups={groups} sortOptions={catalog.sortOptions} />
          <ActiveFilters chips={chips} />

          <ResultsRegion>
            {result.items.length === 0 ? (
              <EmptyState chips={chips} />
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
            {result.items.length > 0 && (
              <LoadMore loaded={result.items.length} total={result.total} page={loadedPages} nextHref={nextHref} gridId="ah-results-grid" />
            )}
          </ResultsRegion>
        </section>
      </div>
    </ListingNavProvider>
  );
}
