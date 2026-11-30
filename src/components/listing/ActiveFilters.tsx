"use client";

import { XIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import type { ListingQuery } from "@/lib/listing-query";
import { useListingNav } from "./ListingNavProvider";

export type ActiveChip = { key: "q" | "category" | "duration"; value: string; label: string };

export function removeChipPatch(query: ListingQuery, chip: ActiveChip): Partial<ListingQuery> {
  if (chip.key === "q") return { q: "" };
  return { [chip.key]: (query[chip.key] as string[]).filter((v) => v !== chip.value) } as Partial<ListingQuery>;
}

/** Removable chips for everything currently narrowing the results, plus "Clear all". */
export function ActiveFilters({ chips }: { chips: ActiveChip[] }) {
  const t = useT();
  const { query, navigate } = useListingNav();
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" data-ah="active-filters">
      <h2 className="sr-only">{t("filters.active")}</h2>
      <ul className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li key={`${chip.key}-${chip.value}`}>
            <button
              type="button"
              onClick={() => navigate(removeChipPatch(query, chip))}
              aria-label={t("filters.remove", { label: chip.label })}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-badge border border-chip-line bg-chip py-1 pl-3 pr-2 text-sm font-medium text-chip-fg hover:border-primary"
            >
              {chip.label}
              <XIcon size={16} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="ah-btn ah-btn-ghost min-h-9 text-sm"
        onClick={() => navigate({ q: "", category: [], duration: [] })}
      >
        {t("filters.clearAll")}
      </button>
    </div>
  );
}
