"use client";

import { useId } from "react";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatPrice } from "@/lib/format";
import { isBookable, optionTotal, useAvailability } from "./AvailabilityProvider";

/**
 * Total + Continue (docs/ux/availability.md §3). Pinned to the bottom of the booking sheet on mobile and
 * the bottom of the booking card on desktop. The total always says what it covers (honest pricing).
 */
export function BookingFooter({ onNeedsSelection }: { onNeedsSelection: () => void }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const { selected, participants, def, reserve, hint, product } = ctx;
  const hintId = useId();

  let label: string;
  if (selected) {
    label = t("availability.total", { amount: formatPrice(optionTotal(selected, participants), locale, selected.price.currency) });
  } else {
    const open = ctx.windowOptions().filter((o) => isBookable(o, participants));
    const cheapest = open.reduce<(typeof open)[number] | null>((min, o) => (!min || o.price.amount < min.price.amount ? o : min), null);
    const base = cheapest ?? { price: product.price };
    label = t("availability.fromTotal", { amount: formatPrice(optionTotal(base, participants), locale, base.price.currency) });
  }
  const pending = reserve.status === "pending";

  return (
    <div data-ah="booking-footer" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 leading-tight" aria-live="polite" aria-atomic="true">
          <span data-ah-part="total" className="block text-lg font-bold text-price">
            {label}
          </span>
          <span className="text-sm text-muted">{t.plural(def.participants.count, participants)}</span>
        </p>
        <button
          type="button"
          data-ah-part="cta"
          className="ah-btn ah-btn-primary shrink-0"
          aria-describedby={hint ? hintId : undefined}
          aria-busy={pending || undefined}
          disabled={pending}
          onClick={async () => {
            if ((await ctx.continueBooking()) === "needsSelection") onNeedsSelection();
          }}
        >
          {pending ? t("availability.continuing") : t("availability.continue")}
        </button>
      </div>
      {hint && (
        <p id={hintId} role="status" className="text-sm font-medium text-danger">
          {t(def.chooseFirst)}
        </p>
      )}
      {reserve.status === "error" && (
        <p role="alert" className="text-sm font-medium text-danger">
          {t("availability.error")}
        </p>
      )}
    </div>
  );
}
