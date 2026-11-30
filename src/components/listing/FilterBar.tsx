"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { FacetOptions, useFacetToggle, type FacetGroup } from "./FilterPanel";

/**
 * Filters as a row of dropdowns ("Category ▾", "Duration ▾"), used when the tenant puts filters above the results
 * (`components.listing.variants.filters = "top"`, wide screens). Each dropdown holds multi-select checkboxes:
 * results update on every tick and the panel stays open, so several options can be chosen in one go.
 * Disclosure pattern: button with aria-expanded; Esc or a click outside closes and returns focus to the button.
 */
export function FilterBar({ groups }: { groups: FacetGroup[] }) {
  const t = useT();
  return (
    <div data-ah-part="filter-bar" role="group" aria-label={t("filters.title")} className="flex-wrap items-center gap-2">
      {groups.map((group) => (
        <FilterDropdown key={group.key} group={group} />
      ))}
    </div>
  );
}

function FilterDropdown({ group }: { group: FacetGroup }) {
  const t = useT();
  const { selected, clear } = useFacetToggle();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const count = selected(group.key).length;

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative" data-ah="filter-dropdown">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex min-h-11 items-center gap-2 rounded-control border px-4 font-medium ${
          count > 0 ? "border-primary bg-primary-soft" : "border-line-strong bg-surface hover:bg-surface-muted"
        }`}
      >
        {group.label}
        {count > 0 && (
          <span className="grid min-w-5 place-items-center rounded-badge bg-primary px-1.5 text-xs font-semibold text-on-primary">
            {count}
            <span className="sr-only"> {t("filters.selected")}</span>
          </span>
        )}
        <ChevronDownIcon size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute left-0 top-full z-20 mt-2 w-72 rounded-card border border-line bg-surface p-4 shadow-card-hover"
        >
          <fieldset>
            <legend className="sr-only">{group.label}</legend>
            <FacetOptions group={group} idPrefix="bar" />
          </fieldset>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <button
              type="button"
              onClick={() => clear(group.key)}
              disabled={count === 0}
              className="min-h-11 rounded-control px-2 font-medium text-primary hover:underline disabled:text-muted disabled:no-underline"
            >
              {t("filters.clear")}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              className="ah-btn ah-btn-primary min-h-11 px-5"
            >
              {t("filters.done")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
