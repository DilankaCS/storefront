"use client";

import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import type { DictKey } from "@/i18n/en";
import { useT } from "@/i18n/client";
import type { BookingStepId } from "@/tenants/types";

/** Where each step lives. Only steps already done link back; you can't skip ahead. */
const STEP_PATH: Partial<Record<BookingStepId, string>> = {
  basket: "/basket",
  details: "/checkout",
  participants: "/checkout/participants",
  review: "/checkout/review",
};

type State = "done" | "current" | "upcoming";

/**
 * Booking journey progress (docs/ux/booking-steps.md): Basket → Your details → Review & pay → Confirmation.
 * Steps and order come from tenant config (`bookingFlow.steps`). ≥640px: numbered row; smaller: "Step 1 of 4"
 * with a segmented bar. Look: --ah-journey-steps-* tokens.
 */
export function JourneySteps({ tenant, steps, current }: { tenant: string; steps: BookingStepId[]; current: BookingStepId }) {
  const t = useT();
  const currentIndex = Math.max(0, steps.indexOf(current));
  const stateOf = (i: number): State => (i < currentIndex ? "done" : i === currentIndex ? "current" : "upcoming");
  const label = (id: BookingStepId) => t(`steps.${id}` as DictKey);

  return (
    <nav aria-label={t("steps.label")} data-ah="journey-steps">
      {/* Small screens: "Step 1 of 4 · Basket" + one bar segment per step (decorative; the list below is for screen readers). */}
      <div className="sm:hidden" aria-hidden="true">
        <p className="text-sm">
          <span className="text-muted">{t("steps.count", { current: currentIndex + 1, total: steps.length })} · </span>
          <span className="font-semibold" style={{ color: "var(--ah-journey-steps-label-active)" }}>
            {label(steps[currentIndex])}
          </span>
        </p>
        <div className="mt-2 flex gap-1">
          {steps.map((id, i) => (
            <span
              key={id}
              className="h-1.5 flex-1 rounded-badge"
              style={{ background: stateOf(i) === "upcoming" ? "var(--ah-journey-steps-line)" : "var(--ah-journey-steps-line-done)" }}
            />
          ))}
        </div>
      </div>

      <ol className="sr-only sm:not-sr-only sm:flex sm:items-center">
        {steps.map((id, i) => {
          const state = stateOf(i);
          const path = STEP_PATH[id];
          const content = (
            <>
              <span
                aria-hidden="true"
                data-ah-part="marker"
                className="grid size-7 shrink-0 place-items-center rounded-full border text-sm font-semibold"
                style={{
                  background: `var(--ah-journey-steps-${state === "upcoming" ? "upcoming" : state === "done" ? "done" : "active"}-bg)`,
                  color: `var(--ah-journey-steps-${state === "upcoming" ? "upcoming" : state === "done" ? "done" : "active"}-text)`,
                  borderColor: state === "upcoming" ? "var(--ah-journey-steps-upcoming-border)" : "transparent",
                }}
              >
                {state === "done" ? <CheckIcon size={16} /> : i + 1}
              </span>
              <span
                className={`text-sm whitespace-nowrap ${state === "current" ? "font-semibold" : "font-medium"}`}
                style={{ color: state === "upcoming" ? "var(--ah-journey-steps-label-muted)" : "var(--ah-journey-steps-label-active)" }}
              >
                {label(id)}
                <span className="sr-only">, {t(`steps.state.${state}` as DictKey)}</span>
              </span>
            </>
          );
          return (
            <li key={id} data-ah-part="step" data-ah-state={state} className="flex items-center sm:flex-1 sm:last:flex-none">
              {state === "done" && path ? (
                <Link href={`/${tenant}${path}`} className="flex min-h-11 items-center gap-2 rounded-control pr-1 hover:underline pointer-fine:min-h-8">
                  {content}
                </Link>
              ) : (
                <span className="flex items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
                  {content}
                </span>
              )}
              {/* Line to the next step: brand colour once this step is done. */}
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="mx-3 hidden h-0.5 min-w-6 flex-1 rounded-badge sm:block"
                  style={{ background: state === "done" ? "var(--ah-journey-steps-line-done)" : "var(--ah-journey-steps-line)" }}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
