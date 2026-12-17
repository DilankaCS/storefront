import { PageIntro } from "@/components/PageIntro";
import { listingLayoutCss, listingLayoutHref } from "./listing-layout";
import type { ResolvedTenant } from "@/tenants/types";

/**
 * Loading state that matches the real layout (same intro variant), so nothing jumps when results arrive.
 * Without `intro` (tenant not resolved yet, e.g. during a client navigation) the intro is a neutral placeholder.
 */
export function ListingSkeleton({
  intro,
  title,
  subtitle,
}: {
  intro?: ResolvedTenant["pageIntro"];
  title?: string;
  subtitle?: string;
}) {
  const searchPlaceholder = (
    <>
      <div className="h-16 animate-pulse rounded-card bg-surface-muted" />
      <div className="mt-4 h-9" />
    </>
  );
  return (
    <div aria-busy="true">
      {intro ? (
        <PageIntro intro={intro} title={title ?? ""} subtitle={subtitle ?? ""}>
          {searchPlaceholder}
        </PageIntro>
      ) : (
        <div className="border-b border-line">
          <div className="ah-container flex flex-col items-center py-12 md:py-16">
            <div className="h-10 w-2/3 max-w-xl animate-pulse rounded-control bg-surface-muted" />
            <div className="mt-4 h-5 w-1/2 max-w-md animate-pulse rounded-control bg-surface-muted" />
            <div className="mt-8 w-full max-w-3xl">{searchPlaceholder}</div>
          </div>
        </div>
      )}
      <style href={listingLayoutHref} precedence="default">
        {listingLayoutCss}
      </style>
      <div data-ah-part="listing-layout" className="ah-container py-8 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-10">
        <div className="mb-4 ml-auto h-11 w-64 animate-pulse rounded-control bg-surface-muted lg:col-span-2" />
        <div data-ah-part="listing-filters" className="hidden flex-col gap-3 lg:flex">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-6 animate-pulse rounded-control bg-surface-muted" />
          ))}
        </div>
        <div>
          <div data-ah-part="listing-grid" className="grid gap-6 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="overflow-hidden rounded-card border border-card-line bg-card">
                <div
                  className="animate-pulse bg-surface-muted"
                  style={{
                    aspectRatio: "var(--ah-product-card-image-ratio)",
                    margin: "var(--ah-product-card-image-inset) var(--ah-product-card-image-inset) 0",
                    borderRadius: "var(--ah-product-card-image-radius)",
                  }}
                />
                <div className="flex flex-col gap-3 p-4">
                  <div className="h-4 w-1/2 animate-pulse rounded-control bg-surface-muted" />
                  <div className="h-5 w-4/5 animate-pulse rounded-control bg-surface-muted" />
                  <div className="h-4 w-full animate-pulse rounded-control bg-surface-muted" />
                  <div className="mt-4 h-7 w-1/3 animate-pulse rounded-control bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
