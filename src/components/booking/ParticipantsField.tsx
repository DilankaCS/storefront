"use client";

import { useId, useState } from "react";
import { ChevronDownIcon, MinusIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { useAvailability } from "./AvailabilityProvider";

/**
 * Participants (or travellers, per product type): a disclosure with a − / + stepper.
 * One count for now; age bands come with the options step (docs/KNOWN_GAPS.md).
 * Look: --ah-booking-field-* tokens.
 */
export function ParticipantsField() {
  const t = useT();
  const { def, participants, setParticipants } = useAvailability();
  const { min, max, label, count } = def.participants;
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const valueId = useId();
  const panelId = useId();

  return (
    <div data-ah="participants-field" className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-semibold text-heading">
        {t(label)}
      </span>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-12 w-full items-center gap-2.5 border px-3.5 text-left"
        style={{ background: "var(--ah-booking-field-bg)", color: "var(--ah-booking-field-text)", borderColor: "var(--ah-booking-field-border)", borderRadius: "var(--ah-booking-field-radius)" }}
      >
        <UsersIcon className="shrink-0 text-muted" />
        <span id={valueId} data-ah-part="value" className="min-w-0 flex-1 truncate font-medium">
          {t.plural(count, participants)}
        </span>
        <ChevronDownIcon className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <div id={panelId} hidden={!open} role="group" aria-labelledby={labelId} className="flex flex-col gap-2 pt-1">
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium">{t(label)}</span>
          <div className="flex items-center gap-2">
            <button type="button" className="ah-icon-btn border border-line-strong disabled:cursor-not-allowed disabled:opacity-40" aria-label={t("availability.decrease")} disabled={participants <= min} onClick={() => setParticipants(participants - 1)}>
              <MinusIcon />
            </button>
            <output aria-live="polite" className="w-8 text-center text-lg font-semibold tabular-nums">
              {participants}
            </output>
            <button type="button" className="ah-icon-btn border border-line-strong disabled:cursor-not-allowed disabled:opacity-40" aria-label={t("availability.increase")} disabled={participants >= max} onClick={() => setParticipants(participants + 1)}>
              <PlusIcon />
            </button>
          </div>
        </div>
        {participants >= max && <p className="text-sm text-muted">{t("availability.maxReached", { max })}</p>}
        <button type="button" className="ah-btn ah-btn-ghost self-end" onClick={() => setOpen(false)}>
          {t("availability.done")}
        </button>
      </div>
    </div>
  );
}
