"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { MapPinIcon, XIcon } from "@/components/icons";
import { useT } from "@/i18n/client";

/**
 * PLACEHOLDER: results map for the listing (see docs/KNOWN_GAPS.md).
 *
 * Two uses:
 * - variant "mini": a small, decorative map in the filter column. The page wraps it in a "Show on map" link.
 * - variant "full": the map view. One pin per result (price label); choosing a pin opens a preview card.
 *
 * Pins are drawn on a plain box at approximate positions (lat/lng scaled to the box). To add a real map
 * (Leaflet, Mapbox, Google…), replace the body of this component only: the props are what a real map needs.
 * Keep: the region label, pins as buttons in result order (keyboard), the preview card, Esc to close it,
 * and no keyboard trap. Styled only with --ah-results-map-* tokens.
 */
export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  location: string;
  /** Formatted amount, e.g. "€140" (the pin label) */
  price: string;
  /** "From" shown before the price in the preview */
  isFrom: boolean;
  /** Short basis, e.g. "/p" (visual) and the full one for screen readers, e.g. "per person" */
  basisShort: string;
  basisFull: string;
  href: string;
  image: { src: string; alt: string };
};

const mapStyle: CSSProperties = {
  backgroundColor: "var(--ah-results-map-bg)",
  backgroundImage:
    "linear-gradient(var(--ah-results-map-grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--ah-results-map-grid-line) 1px, transparent 1px)",
  backgroundSize: "48px 48px",
  borderColor: "var(--ah-results-map-border)",
  borderRadius: "var(--ah-results-map-radius)",
};

const pinStyle = (active: boolean): CSSProperties => ({
  backgroundColor: active ? "var(--ah-results-map-pin-active-bg)" : "var(--ah-results-map-pin-bg)",
  color: active ? "var(--ah-results-map-pin-active-text)" : "var(--ah-results-map-pin-text)",
  borderColor: active ? "var(--ah-results-map-pin-active-bg)" : "var(--ah-results-map-pin-border)",
  borderRadius: "var(--ah-results-map-pin-radius)",
});

type Size = { w: number; h: number };

/** Rounded percentage: server and browser must print the same string (hydration). */
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

/**
 * Scales lat/lng into the box and nudges pins that would overlap, keeping every pin fully inside.
 * Works in pixels (box and pin sizes), returns positions as fractions of the box. A real map clusters instead.
 */
function layout(pins: MapPin[], box: Size, pinSize: (pin: MapPin) => Size): { x: number; y: number }[] {
  if (pins.length === 0) return [];
  const lats = pins.map((p) => p.lat);
  const lngs = pins.map((p) => p.lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const pad = 0.12;
  const scale = (v: number, min: number, max: number) => (max - min < 1e-6 ? 0.5 : pad + (1 - 2 * pad) * ((v - min) / (max - min)));
  const edge = 6;
  const gap = 4;
  const placed: (Size & { x: number; y: number })[] = [];
  for (const pin of pins) {
    const size = pinSize(pin);
    const clamp = (x: number, y: number) => ({
      x: Math.min(box.w - size.w / 2 - edge, Math.max(size.w / 2 + edge, x)),
      y: Math.min(box.h - size.h / 2 - edge, Math.max(size.h / 2 + edge, y)),
    });
    const base = clamp(scale(pin.lng, minLng, maxLng) * box.w, (1 - scale(pin.lat, minLat, maxLat)) * box.h);
    const overlaps = (p: { x: number; y: number }) =>
      placed.some((q) => Math.abs(q.x - p.x) < (q.w + size.w) / 2 + gap && Math.abs(q.y - p.y) < (q.h + size.h) / 2 + gap);
    let pos = base;
    // Spiral outwards until the pin has room
    for (let k = 1; k < 120 && overlaps(pos); k++) {
      const r = (size.h / 2) * Math.sqrt(k);
      pos = clamp(base.x + r * Math.cos(k * 2.4), base.y + r * Math.sin(k * 2.4));
    }
    placed.push({ ...pos, ...size });
  }
  return placed.map((p) => ({ x: p.x / box.w, y: p.y / box.h }));
}

export function ResultsMap({ pins, variant }: { pins: MapPin[]; variant: "mini" | "full" }) {
  return variant === "mini" ? <MiniMap pins={pins} /> : <FullMap pins={pins} />;
}

function MiniMap({ pins }: { pins: MapPin[] }) {
  const spots = layout(pins, { w: 240, h: 180 }, () => ({ w: 10, h: 10 }));
  return (
    <div
      data-ah="results-map"
      data-ah-variant="mini"
      data-ah-placeholder="true"
      aria-hidden="true"
      className="relative w-full overflow-hidden border"
      style={{ ...mapStyle, aspectRatio: "var(--ah-results-map-mini-ratio)", backgroundSize: "24px 24px" }}
    >
      {spots.map((s, i) => (
        <span
          key={pins[i].id}
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
          style={{
            left: pct(s.x),
            top: pct(s.y),
            backgroundColor: "var(--ah-results-map-pin-active-bg)",
            borderColor: "var(--ah-results-map-pin-bg)",
          }}
        />
      ))}
    </div>
  );
}

function FullMap({ pins }: { pins: MapPin[] }) {
  const t = useT();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const previewLinkRef = useRef<HTMLAnchorElement>(null);
  const previewId = useId();
  // Map and pin sizes are measured, so pins are placed by their real size (label length and tenant font vary).
  // Until measured, the label length gives an estimate.
  const [measured, setMeasured] = useState<{ box: Size; pins: Record<string, Size> }>({ box: { w: 900, h: 600 }, pins: {} });
  const spots = layout(pins, measured.box, (pin) => measured.pins[pin.id] ?? { w: pin.price.length * 9 + 28, h: 32 });
  const selected = pins.find((p) => p.id === selectedId) ?? null;

  const pinButton = (id: string) => rootRef.current?.querySelector<HTMLButtonElement>(`[data-ah-pin="${CSS.escape(id)}"]`);
  const close = (returnFocus: boolean) => {
    if (returnFocus && selectedId) pinButton(selectedId)?.focus();
    setSelectedId(null);
  };

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const buttons = [...el.querySelectorAll<HTMLElement>("[data-ah-part=pin]")];
    const observer = new ResizeObserver(() =>
      setMeasured({
        box: { w: el.clientWidth, h: el.clientHeight },
        pins: Object.fromEntries(buttons.map((b) => [b.dataset.ahPin ?? "", { w: b.offsetWidth, h: b.offsetHeight }])),
      }),
    );
    observer.observe(el);
    buttons.forEach((b) => observer.observe(b));
    return () => observer.disconnect();
  }, [pins]);

  // Switching to the map view: bring the map into view if the page was scrolled past it
  useEffect(() => {
    const el = rootRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }, []);

  // Opening a preview moves focus into it, so keyboard users can go straight to the product
  useEffect(() => {
    if (selectedId) previewLinkRef.current?.focus();
  }, [selectedId]);

  return (
    <div>
      <div
        ref={rootRef}
        data-ah="results-map"
        data-ah-variant="full"
        data-ah-placeholder="true"
        role="region"
        aria-label={t("map.label")}
        className="relative scroll-mt-28 overflow-hidden border"
        style={{ ...mapStyle, height: "var(--ah-results-map-height)" }}
        onClick={(e) => e.target === e.currentTarget && close(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && selectedId) {
            e.stopPropagation();
            close(true);
          }
        }}
      >
        {/* Drawn first so pins sit on top of it */}
        <p
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 rounded-control bg-surface px-2 py-1 text-xs text-muted shadow-card"
        >
          {t("map.placeholder")}
        </p>

        <ul data-ah-part="pins" className="contents">
          {pins.map((pin, i) => {
            const active = pin.id === selectedId;
            return (
              <li
                key={pin.id}
                className={`absolute -translate-x-1/2 -translate-y-1/2 ${active ? "z-10" : ""}`}
                style={{ left: pct(spots[i].x), top: pct(spots[i].y) }}
              >
                <button
                  type="button"
                  data-ah-part="pin"
                  data-ah-pin={pin.id}
                  aria-label={t("map.pin", { title: pin.title, price: pin.price })}
                  aria-expanded={active}
                  aria-controls={active ? previewId : undefined}
                  onClick={() => setSelectedId(active ? null : pin.id)}
                  className="inline-flex min-h-8 items-center whitespace-nowrap border px-2.5 text-sm font-semibold tabular-nums shadow-card transition-transform hover:scale-105"
                  style={pinStyle(active)}
                >
                  {pin.price}
                </button>
              </li>
            );
          })}
        </ul>

        {selected && (
          <div
            id={previewId}
            data-ah-part="map-preview"
            className="absolute inset-x-3 bottom-3 z-20 flex gap-3 rounded-card border border-line bg-surface p-3 shadow-card-hover sm:right-auto sm:w-96"
          >
            <div className="relative size-24 shrink-0 overflow-hidden rounded-control">
              <Image src={selected.image.src} alt={selected.image.alt} fill unoptimized sizes="96px" className="object-cover" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 pr-8">
              <h3 className="font-heading text-base font-semibold leading-snug text-heading">
                <Link ref={previewLinkRef} href={selected.href} className="line-clamp-2 hover:underline">
                  {selected.title}
                </Link>
              </h3>
              <p className="flex items-center gap-1 text-sm text-muted">
                <MapPinIcon size={14} />
                <span className="truncate">{selected.location}</span>
              </p>
              <p className="mt-auto flex items-baseline gap-1">
                {selected.isFrom && <span className="text-xs text-muted">{t("price.from")}</span>}
                <span className="font-semibold text-heading">
                  {selected.price}
                  <span className="text-xs font-normal text-muted" aria-hidden="true">
                    {selected.basisShort}
                  </span>
                </span>
                <span className="sr-only">{selected.basisFull}</span>
              </p>
            </div>
            <button
              type="button"
              className="ah-icon-btn absolute right-1 top-1"
              aria-label={t("map.closePreview")}
              onClick={() => close(true)}
            >
              <XIcon size={18} />
            </button>
          </div>
        )}

      </div>
      <p data-ah-part="count" className="mt-3 text-end text-sm text-muted">
        {t("map.count", { count: pins.length })}
      </p>
    </div>
  );
}
