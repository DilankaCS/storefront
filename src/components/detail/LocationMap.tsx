import { MapPinIcon } from "@/components/icons";
import type { T } from "@/i18n/translate";

/**
 * PLACEHOLDER: location map (single pin). See docs/KNOWN_GAPS.md.
 *
 * To add a real map, replace the body of this component only (e.g. Leaflet, Mapbox or Google Maps,
 * loaded client-side). The props are already what a real map needs; the page doesn't change.
 * Keep: the label (a11y), the final size (--ah-map-placeholder-ratio) and no keyboard trap.
 * The address and "Open in maps" link are rendered by the page, outside this component.
 */
export type LocationMapProps = {
  lat: number;
  lng: number;
  /** Name of the place, shown on the pin. */
  label: string;
  address: string;
  t: T;
};

export function LocationMap({ lat, lng, label, t }: LocationMapProps) {
  return (
    <div
      data-ah="location-map"
      data-ah-placeholder="true"
      data-lat={lat}
      data-lng={lng}
      role="img"
      aria-label={t("detail.map.label", { name: label })}
      className="flex flex-col items-center justify-center gap-2 border text-muted"
      style={{
        aspectRatio: "var(--ah-map-placeholder-ratio)",
        background: "var(--ah-map-placeholder-bg)",
        borderColor: "var(--ah-map-placeholder-border)",
        borderRadius: "var(--ah-map-placeholder-radius)",
      }}
    >
      <MapPinIcon size={32} className="text-primary" />
      <span className="font-semibold text-fg">{label}</span>
      <span className="text-sm">{t("detail.map.placeholder")}</span>
    </div>
  );
}
