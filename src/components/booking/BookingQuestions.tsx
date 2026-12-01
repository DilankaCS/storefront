"use client";

import { forwardRef, useId } from "react";
import { useT } from "@/i18n/client";
import { useAvailability } from "./AvailabilityProvider";

/** Up to this many answers show as radio buttons (all visible, one tap); longer lists use a native select. */
const RADIO_LIMIT = 4;

/**
 * What the supplier needs to know (pick-up point, gear, room preference…), from the product data.
 * Shown once a time or departure is chosen, so the first view stays short. Products without
 * questions show nothing. Required questions are marked and checked on Continue.
 * Look: --ah-booking-field-* (select) and --ah-slot-* (radio options) tokens.
 */
export const BookingQuestions = forwardRef<HTMLDivElement>(function BookingQuestions(_, ref) {
  const t = useT();
  const { booking, selected, answers, setAnswer, hint, missingQuestion } = useAvailability();
  const baseId = useId();
  if (!booking.questions.length || !selected) return null;

  return (
    <div ref={ref} data-ah="booking-questions" className="flex flex-col gap-4">
      {booking.questions.map((q) => {
        const id = `${baseId}-${q.id}`;
        const invalid = hint === "questions" && missingQuestion?.id === q.id;
        const errorId = `${id}-error`;
        const legend = (
          <>
            {q.label}
            {q.required ? (
              <span className="text-danger" aria-hidden="true">
                {" "}
                *
              </span>
            ) : (
              <span className="font-normal text-muted"> {t("availability.optional")}</span>
            )}
            {q.required && <span className="sr-only"> {t("availability.required")}</span>}
          </>
        );
        const error = invalid && (
          <p id={errorId} className="text-sm font-medium text-danger">
            {t("availability.answerRequired")}
          </p>
        );

        if (q.options.length <= RADIO_LIMIT) {
          return (
            <fieldset key={q.id} data-ah-part="question" data-question={q.id} aria-describedby={invalid ? errorId : undefined} className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold text-heading">{legend}</legend>
              {q.options.map((o) => {
                const checked = answers[q.id] === o.id;
                return (
                  <label
                    key={o.id}
                    className={`flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm ${checked ? "border-2" : "border"}`}
                    style={{
                      borderRadius: "var(--ah-slot-radius)",
                      background: checked ? "var(--ah-slot-selected-bg)" : "var(--ah-slot-bg)",
                      borderColor: checked ? "var(--ah-slot-selected-border)" : invalid ? "var(--ah-color-danger)" : "var(--ah-slot-border)",
                    }}
                  >
                    <input type="radio" name={id} value={o.id} checked={checked} onChange={() => setAnswer(q.id, o.id)} className="size-4 shrink-0 accent-[var(--ah-color-primary)]" />
                    {o.label}
                  </label>
                );
              })}
              {error}
            </fieldset>
          );
        }

        return (
          <div key={q.id} data-ah-part="question" data-question={q.id} className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-sm font-semibold text-heading">
              {legend}
            </label>
            <select
              id={id}
              value={answers[q.id] ?? ""}
              required={q.required}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? errorId : undefined}
              onChange={(e) => setAnswer(q.id, e.target.value)}
              className="ah-select min-h-12 w-full"
              style={{ borderColor: invalid ? "var(--ah-color-danger)" : "var(--ah-booking-field-border)", borderRadius: "var(--ah-booking-field-radius)", background: "var(--ah-booking-field-bg)" }}
            >
              <option value="" disabled>
                {t("availability.choose")}
              </option>
              {q.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            {error}
          </div>
        );
      })}
    </div>
  );
});
