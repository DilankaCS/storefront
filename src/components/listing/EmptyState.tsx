"use client";

import { SearchIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { removeChipPatch, type ActiveChip } from "./ActiveFilters";
import { useListingNav } from "./ListingNavProvider";

/** Zero results is never a dead end: explain, then offer one-tap ways out (UX_GUIDELINES §4.4). */
export function EmptyState({ chips }: { chips: ActiveChip[] }) {
  const t = useT();
  const { query, navigate } = useListingNav();

  return (
    <div className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
      <SearchIcon size={40} className="mx-auto text-muted" />
      <h2 className="mt-4 text-xl">{t("empty.title")}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">{t("empty.body")}</p>

      {chips.length > 0 && (
        <div className="mt-6">
          <p className="text-sm text-muted">{t("empty.suggestion")}</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {chips.map((chip) => (
              <li key={`${chip.key}-${chip.value}`}>
                <button
                  type="button"
                  className="ah-btn ah-btn-secondary min-h-10 text-sm"
                  onClick={() => navigate(removeChipPatch(query, chip))}
                  aria-label={t("filters.remove", { label: chip.label })}
                >
                  {chip.label} ×
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="ah-btn ah-btn-primary mt-6"
            onClick={() => navigate({ q: "", category: [], duration: [] })}
          >
            {t("empty.clearAll")}
          </button>
        </div>
      )}
    </div>
  );
}
