"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { deepMerge, type DeepPartial } from "@/lib/deep-merge";
import { cssVarsToRule, googleFontsHref, themeToCssVars } from "@/theme/compile";
import type { CardPlacement, ListingFiltersPosition, ProductCardPlacement } from "@/tenants/types";
import type { ComponentTokens, Theme } from "@/theme/theme";

/**
 * TEMPORARY DEMO TOOL — live theme customisation panel ("theme studio").
 * Edits are applied as CSS-variable overrides on top of the tenant's theme, so every real page
 * previews them. "Copy config" exports the changes in TenantConfig shape (theme + components.*.tokens)
 * to paste into src/tenants/<slug>.ts. Nothing is saved: a reload resets it.
 * Hidden when NEXT_PUBLIC_DEMO_TOOLS=false. Internal tool, so its labels are not in the dictionary.
 * The panel has its own fixed neutral look (.ah-studio in globals.css) so edits can't make it unreadable.
 */

type Overrides = Record<string, unknown>; // dotted path ("theme.colors.primary") → value
type Base = { theme: Theme; components: ComponentTokens };

const FONTS = [
  "Inter", "Open Sans", "DM Sans", "Roboto", "Lato", "Montserrat", "Poppins", "Nunito", "Work Sans",
  "Source Sans 3", "Raleway", "Space Grotesk", "Fraunces", "Playfair Display", "Lora",
];
const SERIFS = new Set(["Fraunces", "Playfair Display", "Lora"]);
const fontDef = (family: string) => ({
  family,
  fallback: SERIFS.has(family) ? "Georgia, serif" : "system-ui, sans-serif",
  googleWeights: [400, 500, 600, 700],
});

const SHADOWS = {
  none: "none",
  soft: "0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.08)",
  strong: "0 4px 12px rgba(16, 24, 40, 0.12), 0 12px 32px rgba(16, 24, 40, 0.10)",
};
const DEFAULT_EDGE =
  "inset 0 0 0 1px color-mix(in srgb, var(--ah-color-text) 14%, transparent), inset 0 2px 6px color-mix(in srgb, var(--ah-color-text) 22%, transparent)";
const BUTTON_STYLES = {
  filled: {
    primaryBg: "var(--ah-color-primary)",
    primaryText: "var(--ah-color-on-primary)",
    primaryBorder: "var(--ah-color-primary)",
    primaryBgHover: "var(--ah-color-primary-hover)",
    primaryTextHover: "var(--ah-color-on-primary)",
  },
  outline: {
    primaryBg: "transparent",
    primaryText: "var(--ah-color-primary)",
    primaryBorder: "var(--ah-color-primary)",
    primaryBgHover: "var(--ah-color-primary)",
    primaryTextHover: "var(--ah-color-on-primary)",
  },
};

// ---------- helpers ----------
function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);
}
function toNested(overrides: Overrides): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [path, value] of Object.entries(overrides)) {
    const keys = path.split(".");
    let node = out;
    keys.slice(0, -1).forEach((k) => (node = (node[k] ??= {}) as Record<string, unknown>));
    node[keys[keys.length - 1]] = value;
  }
  return out;
}
function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
/** Mixes a hex colour with white (amount > 0) or black (amount < 0). */
function mix(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const target = amount > 0 ? 255 : 0;
  const a = Math.abs(amount);
  return "#" + rgb.map((v) => Math.round(v + (target - v) * a).toString(16).padStart(2, "0")).join("").toUpperCase();
}
function contrast(a: string, b: string): number | null {
  const lum = (hex: string) => {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    const [r, g, bl] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = lum(a);
  const lb = lum(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// ---------- component ----------
const PLACEMENTS: [CardPlacement, string][] = [
  ["image-top-left", "Photo · top left"],
  ["image-top-right", "Photo · top right"],
  ["image-bottom-left", "Photo · bottom left"],
  ["image-bottom-right", "Photo · bottom right"],
  ["body", "Below the photo"],
];

export function ThemeStudio({
  tenantSlug,
  base,
  basePlacement,
  baseFilters,
  reviews,
}: {
  tenantSlug: string;
  base: Base;
  basePlacement: ProductCardPlacement;
  baseFilters: ListingFiltersPosition;
  /** Rating only shows when the tenant has reviews on */
  reviews: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [overrides, setOverrides] = useState<Overrides>({});
  const [placementOverrides, setPlacementOverrides] = useState<Partial<ProductCardPlacement>>({});
  const placement = useMemo(() => ({ ...basePlacement, ...placementOverrides }), [basePlacement, placementOverrides]);
  const [filtersOverride, setFiltersOverride] = useState<ListingFiltersPosition | null>(null);
  const filters = filtersOverride ?? baseFilters;
  const changeCount =
    Object.keys(overrides).length + Object.keys(placementOverrides).length + (filtersOverride ? 1 : 0);
  const [copied, setCopied] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const nested = useMemo(() => toNested(overrides), [overrides]);
  const effective = useMemo<Base>(
    () => ({
      theme: deepMerge(base.theme, nested.theme as DeepPartial<Theme> | undefined),
      components: deepMerge(base.components, nested.components as DeepPartial<ComponentTokens> | undefined),
    }),
    [base, nested],
  );
  const changed = Object.keys(overrides).length > 0;
  const css = changed
    ? cssVarsToRule(`[data-ah-tenant="${tenantSlug}"][data-ah-tenant]`, themeToCssVars(effective.theme, effective.components))
    : "";
  const fontsHref = changed ? googleFontsHref(effective.theme) : null;

  // Card placement is structural: the cards render every position in demo mode and CSS shows the one
  // named on the tenant wrapper (see ProductCard.tsx), so moving an item = changing a wrapper attribute.
  useEffect(() => {
    const wrapper = document.querySelector(`[data-ah-tenant="${tenantSlug}"]`);
    if (!wrapper) return;
    for (const [item, pos] of Object.entries(placement)) wrapper.setAttribute(`data-ah-card-${item}`, pos);
    wrapper.setAttribute("data-ah-listing-filters", filters);
  }, [tenantSlug, placement, filters]);

  const get = (path: string) => getPath(effective, path) as string;
  const set = (path: string, value: unknown) => setOverrides((o) => ({ ...o, [path]: value }));
  const setMany = (entries: Record<string, unknown>) => setOverrides((o) => ({ ...o, ...entries }));

  useEffect(() => {
    if (!open) return;
    headingRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  // Export in TenantConfig shape: { theme: {...}, components: { button: { tokens: {...} } } }
  const exportConfig = useMemo(() => {
    const out: Record<string, unknown> = {};
    if (nested.theme) out.theme = nested.theme;
    const components: Record<string, Record<string, unknown>> = Object.fromEntries(
      Object.entries((nested.components ?? {}) as Record<string, unknown>).map(([k, v]) => [k, { tokens: v }]),
    );
    if (Object.keys(placementOverrides).length > 0) {
      components.productCard = { ...components.productCard, placement: placementOverrides };
    }
    if (filtersOverride) components.listing = { ...components.listing, variants: { filters: filtersOverride } };
    if (Object.keys(components).length > 0) out.components = components;
    return JSON.stringify(out, null, 2);
  }, [nested, placementOverrides, filtersOverride]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(exportConfig);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the config is also shown in the text box */
    }
  }

  const buttonStyle = get("components.button.primaryBg") === "transparent" ? "outline" : "filled";
  const outline = buttonStyle === "outline";
  const c = (k: string) => get(`theme.colors.${k}`);
  const checks: [string, number | null][] = [
    ["Text on page background", contrast(c("text"), c("bg"))],
    ["Text on cards", contrast(c("text"), c("surface"))],
    ["Secondary text on cards", contrast(c("textMuted"), c("surface"))],
    ["Button text", outline ? contrast(c("primary"), c("surface")) : contrast(c("onPrimary"), c("primary"))],
    ["Links on cards", contrast(c("primary"), c("surface"))],
    ["Prices on cards", contrast(c("price"), c("surface"))],
  ];

  return (
    <>
      {fontsHref && <link rel="stylesheet" href={fontsHref} />}
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}

      <button
        ref={toggleRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls="ah-studio-panel"
        data-ah-demo-float
        className="ah-studio fixed bottom-4 right-4 z-40 min-h-11 rounded-control border border-line bg-surface px-4 text-sm font-semibold shadow-card-hover"
      >
        Customise{changeCount > 0 ? ` (${changeCount})` : ""}
      </button>

      {open && (
        <aside
          id="ah-studio-panel"
          aria-labelledby="ah-studio-title"
          className="ah-studio fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-line bg-surface shadow-card-hover"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div>
              <h2 id="ah-studio-title" ref={headingRef} tabIndex={-1} className="text-base">
                Customise theme
              </h2>
              <p className="text-xs text-muted">Temporary tool · changes reset on reload</p>
            </div>
            <button type="button" onClick={close} className="min-h-11 rounded-control px-3 font-medium hover:bg-surface-muted">
              Close
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-6">
            <Section title="Brand colours">
              <ColorField label="Primary" value={c("primary")} onChange={(v) =>
                  // Hover, soft tint and focus follow the new primary (each can still be fine-tuned below)
                  setMany({
                    "theme.colors.primary": v,
                    "theme.colors.focus": v,
                    "theme.colors.primaryHover": mix(v, -0.2),
                    "theme.colors.primarySoft": mix(v, 0.9),
                  })
                } />
              <ColorField label="Primary (hover)" value={c("primaryHover")} onChange={(v) => set("theme.colors.primaryHover", v)} />
              <ColorField label="Text on primary" value={c("onPrimary")} onChange={(v) => set("theme.colors.onPrimary", v)} />
              <ColorField label="Primary (soft tint)" value={c("primarySoft")} onChange={(v) => set("theme.colors.primarySoft", v)} />
              <ColorField label="Price" value={c("price")} onChange={(v) => set("theme.colors.price", v)} />
            </Section>

            <Section title="Page colours">
              <ColorField label="Page background" value={c("bg")} onChange={(v) => set("theme.colors.bg", v)} />
              <ColorField label="Cards & panels" value={c("surface")} onChange={(v) => set("theme.colors.surface", v)} />
              <ColorField label="Muted surface" value={c("surfaceMuted")} onChange={(v) => set("theme.colors.surfaceMuted", v)} />
              <ColorField label="Text" value={c("text")} onChange={(v) => set("theme.colors.text", v)} />
              <ColorField label="Secondary text" value={c("textMuted")} onChange={(v) => set("theme.colors.textMuted", v)} />
              <ColorField label="Headings" value={c("heading")} onChange={(v) => set("theme.colors.heading", v)} />
              <ColorField label="Borders" value={c("border")} onChange={(v) => set("theme.colors.border", v)} />
            </Section>

            <Section title="Contrast (WCAG AA)">
              <ul className="flex flex-col gap-1.5">
                {checks.map(([label, ratio]) => {
                  const pass = ratio !== null && ratio >= 4.5;
                  return (
                    <li key={label} className="flex items-center justify-between gap-2 text-sm">
                      <span>{label}</span>
                      <span className={`font-semibold ${ratio === null ? "text-muted" : pass ? "text-success" : "text-danger"}`}>
                        {ratio === null ? "n/a" : `${ratio.toFixed(1)}:1 ${pass ? "✓ Pass" : "✗ Fail"}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-xs text-muted">AA needs at least 4.5:1 for normal text.</p>
            </Section>

            <Section title="Typography">
              <SelectField
                label="Body font"
                value={get("theme.typography.body.family")}
                options={FONTS.map((f) => [f, f])}
                onChange={(v) => set("theme.typography.body", fontDef(v))}
              />
              <SelectField
                label="Heading font"
                value={get("theme.typography.heading.family")}
                options={FONTS.map((f) => [f, f])}
                onChange={(v) => set("theme.typography.heading", fontDef(v))}
              />
              <SelectField
                label="Heading weight"
                value={get("theme.typography.headingWeight")}
                options={[["400", "Regular"], ["500", "Medium"], ["600", "Semibold"], ["700", "Bold"]]}
                onChange={(v) => set("theme.typography.headingWeight", v)}
              />
              <SelectField
                label="Heading case"
                value={get("theme.typography.headingTransform")}
                options={[["none", "As written"], ["uppercase", "UPPERCASE"], ["capitalize", "Capitalised"]]}
                onChange={(v) => set("theme.typography.headingTransform", v)}
              />
            </Section>

            <Section title="Shape">
              <SelectField
                label="Buttons"
                value={get("theme.shape.button")}
                options={[["0px", "Square"], ["4px", "Slightly rounded"], ["8px", "Rounded"], ["16px", "Very rounded"], ["999px", "Pill"]]}
                onChange={(v) => set("theme.shape.button", v)}
              />
              <RangeField label="Card corners" value={get("theme.shape.card")} max={32} onChange={(v) => set("theme.shape.card", v)} />
              <RangeField label="Inputs & controls" value={get("theme.shape.control")} max={24} onChange={(v) => set("theme.shape.control", v)} />
              <SelectField
                label="Button style"
                value={buttonStyle}
                options={[["filled", "Filled"], ["outline", "Outline (fills on hover)"]]}
                onChange={(v) =>
                  setMany(
                    Object.fromEntries(
                      Object.entries(BUTTON_STYLES[v as keyof typeof BUTTON_STYLES]).map(([k, val]) => [`components.button.${k}`, val]),
                    ),
                  )
                }
              />
            </Section>

            <Section title="Product card">
              <SelectField
                label="Photo shape"
                value={get("components.productCard.imageRatio")}
                options={[["4 / 3", "4:3 (standard)"], ["3 / 2", "3:2 (wider)"], ["16 / 9", "16:9 (wide)"], ["1 / 1", "Square"]]}
                onChange={(v) => set("components.productCard.imageRatio", v)}
              />
              <RangeField label="Photo frame" value={get("components.productCard.imageInset")} max={16} onChange={(v) => set("components.productCard.imageInset", v)} />
              <SelectField
                label="Photo edge"
                value={get("components.productCard.imageEdge") === "none" ? "none" : "set"}
                options={[["set", "Set into the card"], ["none", "None"]]}
                onChange={(v) => set("components.productCard.imageEdge", v === "none" ? "none" : DEFAULT_EDGE)}
              />
              <SelectField
                label="Card shadow"
                value={(Object.entries(SHADOWS).find(([, s]) => s === get("theme.elevation.card"))?.[0]) ?? "soft"}
                options={[["none", "None (flat)"], ["soft", "Soft"], ["strong", "Strong"]]}
                onChange={(v) => set("theme.elevation.card", SHADOWS[v as keyof typeof SHADOWS])}
              />
            </Section>

            <Section title="Listing layout">
              <SelectField
                label="Filters"
                value={filters}
                options={[["sidebar", "Left sidebar"], ["top", "Above the results"]]}
                onChange={(v) => setFiltersOverride(v as ListingFiltersPosition)}
              />
              <SelectField
                label="Cards per row"
                value={get("components.listing.columns")}
                options={[["2", "2 (widest cards)"], ["3", "3"], ["4", "4 (compact)"]]}
                onChange={(v) => set("components.listing.columns", v)}
              />
              <p className="text-xs text-muted">
                Applies on wide screens (1024px+ for filters, 1280px+ for cards per row). Phones always use the Filters button and
                fewer columns. With 4 per row, filters above the results keep the cards wide enough.
              </p>
            </Section>

            <Section title="Card layout">
              <SelectField
                label="Price position"
                value={placement.price}
                options={PLACEMENTS}
                onChange={(v) => setPlacementOverrides((o) => ({ ...o, price: v as CardPlacement }))}
              />
              <SelectField
                label="Category position"
                value={placement.category}
                options={PLACEMENTS}
                onChange={(v) => setPlacementOverrides((o) => ({ ...o, category: v as CardPlacement }))}
              />
              <SelectField
                label="Rating position"
                value={placement.rating}
                options={PLACEMENTS}
                onChange={(v) => setPlacementOverrides((o) => ({ ...o, rating: v as CardPlacement }))}
              />
              <p className="text-xs text-muted">
                Items placed in the same corner stack.{reviews ? "" : " Ratings are off for this tenant (reviews feature), so Rating position has no effect."}
              </p>
            </Section>

            <Section title="Spacing">
              <SelectField
                label="Density"
                value={get("theme.layout.density")}
                options={[["compact", "Compact"], ["comfortable", "Comfortable"], ["spacious", "Spacious"]]}
                onChange={(v) => set("theme.layout.density", v)}
              />
            </Section>

            <Section title="Export">
              <p className="mb-2 text-xs text-muted">Paste into the tenant file (src/tenants/{tenantSlug}.ts), merged with its existing theme and components.</p>
              <textarea
                readOnly
                aria-label="Config changes"
                value={changeCount > 0 ? exportConfig : "// No changes yet"}
                className="ah-input h-40 w-full font-mono text-xs"
              />
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={copy}
                  disabled={changeCount === 0}
                  className="min-h-11 flex-1 rounded-control bg-primary px-4 font-semibold text-on-primary disabled:opacity-50"
                >
                  {copied ? "Copied ✓" : "Copy config"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOverrides({});
                    setPlacementOverrides({});
                    setFiltersOverride(null);
                  }}
                  disabled={changeCount === 0}
                  className="min-h-11 rounded-control border border-line-strong px-4 font-semibold disabled:opacity-50"
                >
                  Reset
                </button>
              </div>
              <p role="status" className="sr-only">{copied ? "Config copied" : ""}</p>
            </Section>
          </div>
        </aside>
      )}
    </>
  );
}

// ---------- fields ----------
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="border-b border-line py-3">
      <summary className="cursor-pointer py-1 text-sm font-semibold">{title}</summary>
      <div className="mt-2 flex flex-col gap-3">{children}</div>
    </details>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const isHex = hexToRgb(value) !== null;
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm">{label}</label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={isHex && value.length === 7 ? value : "#000000"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-9 w-11 cursor-pointer rounded-control border border-line bg-surface p-0.5"
        />
        <input
          type="text"
          aria-label={`${label} hex`}
          value={draft ?? value}
          onChange={(e) => {
            setDraft(e.target.value);
            if (hexToRgb(e.target.value)) onChange(e.target.value.toUpperCase());
          }}
          onBlur={() => setDraft(null)}
          className="ah-input h-9 min-h-9 w-24 px-2 font-mono text-xs"
        />
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
}) {
  const id = useId();
  const known = options.some(([v]) => v === value);
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="ah-select min-h-9 w-44 text-sm">
        {!known && <option value={value}>Custom ({value})</option>}
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}

function RangeField({ label, value, max, onChange }: { label: string; value: string; max: number; onChange: (v: string) => void }) {
  const id = useId();
  const n = Number.parseInt(value, 10);
  const num = Number.isFinite(n) ? Math.min(n, max) : 0;
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm">{label}</label>
      <div className="flex w-44 items-center gap-2">
        <input
          id={id}
          type="range"
          min={0}
          max={max}
          value={num}
          onChange={(e) => onChange(`${e.target.value}px`)}
          className="flex-1 accent-primary"
        />
        <span className="w-10 text-right font-mono text-xs">{num}px</span>
      </div>
    </div>
  );
}
