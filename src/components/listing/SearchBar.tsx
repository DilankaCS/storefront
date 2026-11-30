"use client";

import { useState, type FormEvent } from "react";
import { SearchIcon, XIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { useListingNav } from "./ListingNavProvider";

/**
 * One search box with a visible label and the button inside it.
 * Styled by --ah-search-bar-* tokens. Remount with `key={query.q}` so it resets when the URL changes.
 */
export function SearchBar() {
  const t = useT();
  const { query, navigate } = useListingNav();
  const [value, setValue] = useState(query.q);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate({ q: value.trim() });
  };

  const clear = () => {
    setValue("");
    if (query.q) navigate({ q: "" });
  };

  return (
    <form
      role="search"
      onSubmit={submit}
      data-ah="search-bar"
      className="flex items-center gap-2 border p-2 pl-4 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-focus"
      style={{
        background: "var(--ah-search-bar-bg)",
        borderColor: "var(--ah-search-bar-border)",
        borderRadius: "var(--ah-search-bar-radius)",
        boxShadow: "var(--ah-search-bar-shadow)",
      }}
    >
      <SearchIcon size={22} className="shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <label htmlFor="listing-search" className="block text-xs font-semibold text-fg">
          {t("search.fieldLabel")}
        </label>
        <input
          id="listing-search"
          type="search"
          name="q"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t("search.placeholder")}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          className="w-full bg-transparent py-0.5 text-base text-fg placeholder:text-muted focus-visible:outline-none"
        />
      </div>
      {value && (
        <button type="button" onClick={clear} aria-label={t("search.clear")} className="ah-icon-btn shrink-0 text-muted">
          <XIcon size={18} />
        </button>
      )}
      <button type="submit" className="ah-btn ah-btn-primary min-h-12 shrink-0 px-5 sm:px-7">
        <SearchIcon size={18} className="sm:hidden" />
        <span className="sr-only sm:not-sr-only">{t("search.submit")}</span>
      </button>
    </form>
  );
}
