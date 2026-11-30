"use client";

import { useT } from "@/i18n/client";
import type { ListingQuery } from "@/lib/listing-query";
import { useListingNav } from "./ListingNavProvider";

export type FacetOption = { value: string; label: string; count: number };
export type FacetGroup = { key: "category" | "duration"; label: string; options: FacetOption[] };

/** Toggling one option of a multi-select facet (checkboxes: any number can be on). */
export function useFacetToggle() {
  const { query, navigate } = useListingNav();
  const selected = (key: FacetGroup["key"]) => query[key] as string[];
  const toggle = (key: FacetGroup["key"], value: string) => {
    const current = selected(key);
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    navigate({ [key]: next } as Partial<ListingQuery>);
  };
  const clear = (key: FacetGroup["key"]) => navigate({ [key]: [] } as Partial<ListingQuery>);
  return { selected, toggle, clear };
}

/**
 * One facet's checkboxes with result counts. Used by the sidebar/sheet (FilterPanel) and the dropdowns (FilterBar).
 * Options with 0 results are disabled, not hidden, so the layout stays stable (UX_GUIDELINES §4.3).
 */
export function FacetOptions({ group, idPrefix }: { group: FacetGroup; idPrefix: string }) {
  const t = useT();
  const { selected, toggle } = useFacetToggle();

  return (
    <ul className="flex flex-col gap-0.5">
      {group.options.map((option) => {
        const id = `${idPrefix}-${group.key}-${option.value}`;
        const checked = selected(group.key).includes(option.value);
        const disabled = option.count === 0 && !checked;
        return (
          <li key={option.value}>
            <label
              htmlFor={id}
              className={`-mx-2 flex min-h-11 items-center gap-3 rounded-control px-2 ${
                disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-surface-muted"
              }`}
            >
              <input
                id={id}
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() => toggle(group.key, option.value)}
                className="size-5 shrink-0 accent-primary"
              />
              <span className="flex-1">{option.label}</span>
              <span className="text-sm tabular-nums text-muted" aria-hidden="true">
                {option.count}
              </span>
              <span className="sr-only">({t.plural("filters.optionCount", option.count)})</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** All filter groups stacked as checkbox lists (sidebar and mobile sheet). */
export function FilterPanel({ groups, idPrefix }: { groups: FacetGroup[]; idPrefix: string }) {
  return (
    <div className="flex flex-col divide-y divide-line" data-ah="filter-panel">
      {groups.map((group) => (
        // Padding lives on a wrapper div: padding on <fieldset> pushes content away from the <legend> unevenly.
        <div key={group.key} className="py-5 first:pt-0 last:pb-0">
          <fieldset>
            <legend className="mb-3 font-heading text-base font-semibold text-heading">{group.label}</legend>
            <FacetOptions group={group} idPrefix={idPrefix} />
          </fieldset>
        </div>
      ))}
    </div>
  );
}
