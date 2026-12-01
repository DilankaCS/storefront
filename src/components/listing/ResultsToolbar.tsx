"use client";

import { useEffect, useRef } from "react";
import { GlobeIcon, GridIcon, SlidersIcon, XIcon } from "@/components/icons";
import type { SortKey } from "@/data/types";
import { useT } from "@/i18n/client";
import type { DictKey } from "@/i18n/en";
import { FilterBar } from "./FilterBar";
import { FilterPanel, type FacetGroup } from "./FilterPanel";
import { useListingNav } from "./ListingNavProvider";

/**
 * Result count + sort, and on mobile the "Filters" button that opens a bottom sheet.
 * The count is a polite live region so screen readers hear when results change.
 */
export function ResultsToolbar({
  total,
  groups,
  sortOptions,
  map,
}: {
  total: number;
  groups: FacetGroup[];
  sortOptions: SortKey[];
  /** Tenant has the map feature on: show the Map view / Grid view switch */
  map: boolean;
}) {
  const t = useT();
  const { query, navigate, isPending } = useListingNav();
  const sheetRef = useRef<HTMLDialogElement>(null);
  const activeFilterCount = query.category.length + query.duration.length;

  // Close the sheet if the viewport grows to desktop while it's open.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && sheetRef.current?.close();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const closeSheet = () => sheetRef.current?.close();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Filter dropdowns (only shown when the tenant puts filters above the results) share the row with sort */}
        <FilterBar groups={groups} />
        {map && (
          // One button that names the other view. It sits with the filter dropdowns (filters on top). With filters
          // in the column, "Map view" is hidden on wide screens (the column has the mini map) and "Grid view" moves
          // next to Sort (listing-layout.ts). "Grid view" always shows: it is the way back.
          <button
            type="button"
            data-ah-part="view-toggle"
            data-ah-view-target={query.view === "map" ? "grid" : "map"}
            className="ah-btn ah-btn-secondary px-4"
            onClick={() => navigate({ view: query.view === "map" ? "grid" : "map" })}
          >
            {query.view === "map" ? <GridIcon size={18} /> : <GlobeIcon size={18} />}
            {query.view === "map" ? t("view.grid") : t("view.map")}
          </button>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {/* Count is not shown visually (design decision), but screen readers still hear it when results change */}
          <span className="sr-only">{t.plural("results.count", total)}</span>
          {isPending && <span className="sr-only">{t("results.updating")}</span>}
        </p>

        <div data-ah-part="toolbar-end" className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            className="ah-btn ah-btn-secondary px-4 lg:hidden"
            aria-haspopup="dialog"
            onClick={() => sheetRef.current?.showModal()}
          >
            <SlidersIcon size={18} />
            {t("filters.open")}
            {activeFilterCount > 0 && (
              <span className="grid min-w-6 place-items-center rounded-badge bg-primary px-1.5 text-xs font-semibold text-on-primary">
                {activeFilterCount}
              </span>
            )}
          </button>

          <label className="flex items-center gap-2">
            <span className="sr-only text-sm text-muted sm:not-sr-only">{t("sort.label")}</span>
            <select
              className="ah-select"
              value={query.sort}
              onChange={(e) => navigate({ sort: e.target.value as SortKey })}
            >
              {sortOptions.map((key) => (
                <option key={key} value={key}>
                  {t(`sort.${key}` as DictKey)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Mobile filter bottom sheet — native dialog gives focus trap, Esc to close and Back-friendly behaviour */}
      <dialog
        ref={sheetRef}
        className="ah-sheet lg:hidden"
        aria-labelledby="filter-sheet-title"
        onClick={(e) => e.target === sheetRef.current && closeSheet()}
      >
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-2">
            <h2 id="filter-sheet-title" className="text-lg">
              {t("filters.title")}
            </h2>
            <button type="button" className="ah-icon-btn -mr-2" aria-label={t("filters.close")} onClick={closeSheet}>
              <XIcon size={22} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-5">
            <FilterPanel groups={groups} idPrefix="sheet" />
          </div>
          <div className="flex gap-3 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              className="ah-btn ah-btn-secondary"
              disabled={activeFilterCount === 0}
              onClick={() => navigate({ category: [], duration: [] })}
            >
              {t("filters.clearAll")}
            </button>
            <button type="button" className="ah-btn ah-btn-primary flex-1" onClick={closeSheet} aria-live="polite">
              {isPending ? t("results.updating") : t.plural("filters.show", total)}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
