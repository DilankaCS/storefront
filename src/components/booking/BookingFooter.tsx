"use client";

import { useId } from "react";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatPrice } from "@/lib/format";
import { isBookable, useAvailability } from "./AvailabilityProvider";

/**
 * Total + Continue (docs/ux/availability.md §3). Pinned to the bottom of the booking sheet on mobile and
 * the bottom of the booking card on desktop. The total always says what it covers (honest pricing).
 */
export function BookingFooter({ ctaLabel, onNeedsSelection, onNeedsAnswers }: { ctaLabel: string; onNeedsSelection: () => void; onNeedsAnswers: (questionId: string) => void }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const { selected, participants, def, reserve, hint, product, totalPeople } = ctx;
  const hintId = useId();

  let label: string;
  if (selected) {
    label = t("availability.total", { amount: formatPrice(ctx.totalFor(selected), locale, selected.price.currency) });
  } else {
    const open = ctx.windowOptions().filter((o) => isBookable(o, participants));
    const cheapest = open.reduce<(typeof open)[number] | null>((min, o) => (!min || o.price.amount < min.price.amount ? o : min), null);
    const base = cheapest ?? { price: product.price };
    label = t("availability.fromTotal", { amount: formatPrice(ctx.totalFor(base), locale, base.price.currency) });
  }
  const pending = reserve.status === "pending";
  // Products sold by rate ask for an option, not a time.
  const byRate = !!ctx.activeDay && ctx.optionsOn(ctx.activeDay).some((o) => o.label && !o.start);

  return (
    <div data-ah="booking-footer" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 leading-tight" aria-live="polite" aria-atomic="true">
          <span data-ah-part="total" className="block text-lg font-bold text-price">
            {label}
          </span>
          <span className="text-sm text-muted">{t.plural(def.participants.count, totalPeople)}</span>
        </p>
        <button
          type="button"
          data-ah-part="cta"
          className="ah-btn ah-btn-primary shrink-0"
          aria-describedby={hint ? hintId : undefined}
          aria-busy={pending || undefined}
          // aria-disabled (not disabled) while checking, so keyboard focus stays on the button.
          aria-disabled={pending || undefined}
          onClick={async () => {
            if (pending) return;
            const result = await ctx.continueBooking();
            if (result === "needsSelection") onNeedsSelection();
            if (result === "needsAnswers" && ctx.missingQuestion) onNeedsAnswers(ctx.missingQuestion.id);
          }}
        >
          {pending ? t("availability.continuing") : ctx.when.kind === "chip" && ctx.when.auto ? t("detail.cta.checkAvailability") : ctaLabel}
        </button>
      </div>
      {hint && (
        <p id={hintId} role="status" className="text-sm font-medium text-danger">
          {hint === "questions" ? t("availability.answerQuestions") : ctx.when.kind === "chip" && ctx.when.auto ? t("availability.pickDateFirst") : byRate ? t("availability.chooseFirst.option") : t(def.chooseFirst)}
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
