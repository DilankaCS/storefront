"use client";

import { useId } from "react";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatPrice } from "@/lib/format";
import { useAvailability } from "./AvailabilityProvider";

/**
 * Who's going: one − / + stepper per participant group, always visible (no dropdown to open).
 * The groups come from the product (Adults / Children / Infants, Climbers, Travellers…), with their age
 * range and price per person, so different products show different rows without code changes.
 * Look: --ah-stepper-* tokens.
 */
export function ParticipantsField() {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const { booking, counts, def, product, totalPeople } = ctx;
  const titleId = useId();
  const perPerson = product.price.basis === "person";
  const plain = booking.bands.length === 1 && booking.bands[0].ageMin === undefined && booking.bands[0].price === undefined;
  const atMax = totalPeople >= booking.maxTotal;

  return (
    <div role="group" aria-labelledby={titleId} data-ah="participants-field" className="flex flex-col gap-2">
      {/* One plain group: its stepper row carries the label, so the heading isn't repeated. */}
      <span id={titleId} className={plain ? "sr-only" : "text-sm font-semibold text-heading"}>
        {t(def.participants.label)}
      </span>
      <ul className="flex flex-col divide-y" style={{ borderColor: "var(--ah-stepper-divider)" }}>
        {booking.bands.map((band) => {
          const n = counts[band.id] ?? 0;
          const labelId = `${titleId}-${band.id}`;
          const age = band.ageMin !== undefined && band.ageMax !== undefined ? t("availability.ageRange", { min: band.ageMin, max: band.ageMax }) : null;
          const price = perPerson && band.price !== undefined ? (band.price === 0 ? t("availability.free") : formatPrice(band.price, locale, product.price.currency)) : null;
          return (
            <li key={band.id} data-ah-part="band" className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0" style={{ borderColor: "var(--ah-stepper-divider)" }}>
              <div id={labelId} className="min-w-0 leading-snug">
                <span className={plain ? "block text-sm font-semibold text-heading" : "block font-medium"}>{band.label}</span>
                {(age || price) && (
                  <span className="block text-sm text-muted">
                    {[age, price].filter(Boolean).join(" · ")}
                  </span>
                )}
              </div>
              <div className="-mr-1.5 flex shrink-0 items-center">
                <StepButton label={`${t("availability.decrease")}: ${band.label}`} disabled={!ctx.canRemove(band.id)} onClick={() => ctx.setCount(band.id, n - 1)}>
                  <MinusIcon size={14} strokeWidth={2.25} />
                </StepButton>
                <output aria-labelledby={labelId} aria-live="polite" className="w-6 text-center text-base font-semibold tabular-nums">
                  {n}
                </output>
                <StepButton label={`${t("availability.increase")}: ${band.label}`} disabled={!ctx.canAdd(band.id)} onClick={() => ctx.setCount(band.id, n + 1)}>
                  <PlusIcon size={14} strokeWidth={2.25} />
                </StepButton>
              </div>
            </li>
          );
        })}
      </ul>
      {(booking.minTotal > 1 || atMax) && (
        <p className="text-sm text-muted">
          {atMax ? t("availability.maxReached", { max: booking.maxTotal }) : t("availability.minTotal", { min: booking.minTotal })}
        </p>
      )}
    </div>
  );
}

/**
 * A compact 32px circle inside a 44px tap area (UX_GUIDELINES: targets stay ≥ 44px on touch).
 * Disabled stays visible (outlined, faded) so the limit is clear.
 */
function StepButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className="group inline-flex size-11 items-center justify-center rounded-full disabled:cursor-not-allowed">
      <span
        aria-hidden="true"
        className="inline-flex size-8 items-center justify-center rounded-full border transition-opacity group-disabled:opacity-40 group-hover:group-enabled:opacity-90"
        style={{
          background: disabled ? "var(--ah-stepper-bg)" : "var(--ah-stepper-active-bg)",
          color: disabled ? "var(--ah-stepper-text)" : "var(--ah-stepper-active-text)",
          borderColor: disabled ? "var(--ah-stepper-border)" : "var(--ah-stepper-active-bg)",
        }}
      >
        {children}
      </span>
    </button>
  );
}
