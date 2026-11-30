"use client";

import { useT } from "@/i18n/client";
import { useListingNav } from "./ListingNavProvider";

/**
 * "Popular:" chips under the search box — one tap to browse a category without typing.
 * Options are the tenant's first configured categories. Toggles like a filter (aria-pressed).
 */
export function QuickPicks({
  options,
  onMedia,
  centered,
}: {
  options: { value: string; label: string }[];
  onMedia: boolean;
  centered: boolean;
}) {
  const t = useT();
  const { query, navigate } = useListingNav();
  if (options.length === 0) return null;

  return (
    // Mobile: one horizontally scrollable row (doesn't push results down). Larger screens: wraps.
    <div
      className={`-mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 ${
        centered ? "sm:justify-center" : ""
      }`}
      data-ah="quick-picks"
    >
      <span
        className={`mr-1 shrink-0 text-sm font-medium ${onMedia ? "" : "text-muted"}`}
        style={onMedia ? { color: "var(--ah-color-on-media)" } : undefined}
      >
        {t("search.quickPicks")}
      </span>
      {options.map((option) => {
        const active = query.category.length === 1 && query.category[0] === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => navigate({ category: active ? [] : [option.value] })}
            className={`min-h-9 shrink-0 whitespace-nowrap rounded-badge border px-3.5 text-sm font-medium transition-colors ${
              active ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-fg hover:border-primary"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
