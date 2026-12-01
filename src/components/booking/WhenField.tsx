"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { CalendarIcon, ChevronDownIcon, XIcon } from "@/components/icons";
import { useT, useTenantLocale } from "@/i18n/client";
import { daysBetween, formatDateRange, formatDay, type ISODate } from "@/lib/dates";
import { Calendar, type Band, type DayInfo } from "./Calendar";
import { useAvailability, type When } from "./AvailabilityProvider";

export type PanelMode = "popover" | "sheet";

/**
 * The "When" field (docs/ux/availability.md §3). Opens a panel with quick-choice chips, the calendar and a key.
 * - popover (desktop card): modal dialog placed like a dropdown under the field; choosing anything applies it and closes. Esc / click outside / scrolling close.
 * - sheet (mobile booking sheet): modal bottom sheet with a draft; Clear and Apply.
 * Look: --ah-booking-field-*, --ah-popover-*, --ah-availability-chip-*, --ah-calendar-* tokens.
 */
export type WhenFieldHandle = { open: () => void };

export const WhenField = forwardRef<WhenFieldHandle, { mode: PanelMode; months: number }>(function WhenField({ mode, months }, ref) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  const valueId = useId();
  // Nothing picked yet: the field is the first step, so it gets the prompt border.
  const neutral = ctx.when.kind === "chip" && !!ctx.when.auto && !ctx.activeDay && !ctx.selected;
  const showFillingUp = neutral && ctx.fillingUp;
  const noteId = useId();

  const close = () => dialogRef.current?.close();

  const openPanel = () => {
    const dialog = dialogRef.current;
    const button = buttonRef.current;
    if (!dialog || !button || dialog.open) return;
    if (mode === "popover") {
      // Modal dialog in the top layer (never clipped by the scrolling booking card), placed like a dropdown:
      // under the field, right edges aligned; above it when there's clearly more room up there.
      // Placed directly on the element BEFORE showModal(): if it opened unplaced for even one render, the
      // browser would focus (and scroll to) it in the wrong spot, and that scroll would close it again.
      const r = button.getBoundingClientRect();
      const gap = 8;
      const below = window.innerHeight - r.bottom - gap * 2;
      const above = r.top - gap * 2;
      const up = below < 460 && above > below;
      Object.assign(dialog.style, {
        right: `${window.innerWidth - r.right}px`,
        top: up ? "" : `${r.bottom + gap}px`,
        bottom: up ? `${window.innerHeight - r.top + gap}px` : "",
        maxHeight: `${up ? above : below}px`,
      });
    }
    dialog.showModal();
    setOpen(true);
  };

  // Lets the date strip's "More dates" tile open the same panel.
  useImperativeHandle(ref, () => ({ open: openPanel }));

  // Desktop dropdown: the page moving under it would detach it from the field, so it closes.
  useEffect(() => {
    if (!open || mode !== "popover") return;
    const onScroll = () => dialogRef.current?.close();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [open, mode]);

  return (
    <div data-ah="when-field" className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-semibold text-heading">
        {t("availability.when")}
      </span>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-describedby={showFillingUp ? noteId : undefined}
        onClick={() => (open ? close() : openPanel())}
        className="relative flex min-h-12 w-full items-center gap-2.5 border px-3.5 text-left"
        style={{ background: "var(--ah-booking-field-bg)", color: "var(--ah-booking-field-text)", borderColor: neutral ? "var(--ah-booking-field-prompt-border)" : "var(--ah-booking-field-border)", borderWidth: neutral ? 2 : 1, borderRadius: "var(--ah-booking-field-radius)" }}
      >
        <CalendarIcon className={`shrink-0 ${neutral ? "text-primary" : "text-muted"}`} />
        <span id={valueId} data-ah-part="value" className={`min-w-0 flex-1 truncate ${ctx.when.kind === "chip" && ctx.when.auto && !ctx.activeDay && !ctx.selected ? "text-muted" : "font-medium"}`}>
          {whenLabel(ctx.when, ctx, t, locale)}
        </span>
        <ChevronDownIcon className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        {/* Notched label on the top border: only when the data says the coming days are really filling up. */}
        {showFillingUp && (
          <span
            id={noteId}
            data-ah-part="filling-up"
            className="absolute right-3 top-0 -translate-y-1/2 whitespace-nowrap px-1.5 text-xs font-semibold leading-none text-warning"
            style={{ background: "var(--ah-booking-field-bg)" }}
          >
            {t(ctx.def.mode === "departures" ? "availability.fillingUp.departures" : "availability.fillingUp")}
          </span>
        )}
      </button>

      <dialog
        ref={dialogRef}
        data-ah="when-panel"
        data-ah-variant={mode}
        aria-label={t("availability.panel.title")}
        className={mode === "sheet" ? "ah-sheet" : "ah-popover"}
        style={{ ["--ah-popover-months" as string]: months }}
        onClose={() => {
          setOpen(false);
          buttonRef.current?.focus();
        }}
        // A click on the (transparent) backdrop lands on the dialog element itself: close, like a dropdown.
        onClick={(e) => {
          if (mode === "popover" && e.target === e.currentTarget) close();
        }}
      >
        {open && ctx.today && ctx.maxDate && <PanelBody mode={mode} months={months} today={ctx.today} maxDate={ctx.maxDate} onDone={close} />}
      </dialog>
    </div>
  );
});

function whenLabel(when: When, ctx: ReturnType<typeof useAvailability>, t: ReturnType<typeof useT>, locale: string): string {
  // A day tapped in the strip is the choice, so the field names it.
  if (when.kind === "chip" && ctx.activeDay) return formatDay(ctx.activeDay, locale);
  if (when.kind === "chip" && ctx.selected?.end) return formatDateRange(ctx.selected.date, ctx.selected.end, locale);
  if (when.kind === "chip" && when.auto) return t("availability.pickDate");
  if (when.kind === "chip") return t((ctx.def.chips.find((c) => c.id === when.id) ?? ctx.def.chips[0]).label);
  const dep = ctx.def.mode === "departures" ? ctx.optionsOn(when.date).find((o) => o.end) : undefined;
  return dep?.end ? formatDateRange(when.date, dep.end, locale) : formatDay(when.date, locale);
}

function PanelBody({ mode, months, today, maxDate, onDone }: { mode: PanelMode; months: number; today: ISODate; maxDate: ISODate; onDone: () => void }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const { def, config } = ctx;
  const [draft, setDraft] = useState<When>(ctx.when);
  const [hover, setHover] = useState<ISODate | null>(null);
  const activeChip = useRef<HTMLButtonElement>(null);
  const departures = def.mode === "departures";

  useEffect(() => {
    if (draft.kind === "chip") activeChip.current?.focus();
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (w: When) => {
    if (mode === "popover") {
      ctx.setWhen(w);
      onDone();
    } else setDraft(w);
  };

  const departureOn = (d: ISODate) => ctx.optionsOn(d).find((o) => o.end);
  const bandOf = (d: ISODate | null): Band | null => {
    const dep = d ? departureOn(d) : undefined;
    return dep?.end ? { start: dep.date, end: dep.end } : null;
  };

  const dayInfo = (d: ISODate): DayInfo => {
    const options = ctx.optionsOn(d);
    const open = options.some((o) => !o.soldOut);
    if (!ctx.isChecked(d)) {
      // Packages only allow known departure days; activities can check any later day on demand.
      return departures ? { selectable: false, mark: null, label: "availability.day.notChecked" } : { selectable: true, mark: null, label: "availability.day.notChecked" };
    }
    if (open) return { selectable: true, mark: "available", label: "availability.day.available" };
    if (options.length) return { selectable: false, mark: "soldOut", label: "availability.day.soldOut" };
    return departures ? { selectable: false, mark: null, label: "availability.day.noDeparture" } : { selectable: false, mark: "soldOut", label: "availability.day.soldOut" };
  };

  const selectedDate = draft.kind === "date" ? draft.date : null;
  const trip = departures ? (bandOf(hover) ?? bandOf(selectedDate)) : null;

  return (
    <div className={`flex flex-col ${mode === "sheet" ? "max-h-[88dvh]" : ""}`}>
      {mode === "sheet" && (
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
          <h2 className="text-lg">{t("availability.panel.title")}</h2>
          <button type="button" className="ah-icon-btn" aria-label={t("availability.close")} onClick={onDone}>
            <XIcon />
          </button>
        </div>
      )}

      <div className={`flex flex-col gap-4 p-4 ${mode === "sheet" ? "min-h-0 flex-1 overflow-y-auto" : "md:p-5"}`}>
        <div role="group" aria-label={t("availability.quickChoices")} data-ah-part="chips" className="flex flex-wrap gap-2">
          {def.chips.map((chip) => {
            const pressed = draft.kind === "chip" && draft.id === chip.id && !draft.auto;
            return (
              <button
                key={chip.id}
                ref={pressed ? activeChip : undefined}
                type="button"
                aria-pressed={pressed}
                onClick={() => choose({ kind: "chip", id: chip.id })}
                className="min-h-11 border px-4 text-sm font-semibold"
                style={{
                  borderRadius: "var(--ah-availability-chip-radius)",
                  background: pressed ? "var(--ah-availability-chip-selected-bg)" : "var(--ah-availability-chip-bg)",
                  color: pressed ? "var(--ah-availability-chip-selected-text)" : "var(--ah-availability-chip-text)",
                  borderColor: pressed ? "var(--ah-availability-chip-selected-border)" : "var(--ah-availability-chip-border)",
                }}
              >
                {t(chip.label)}
              </button>
            );
          })}
        </div>

        <Calendar
          months={months}
          today={today}
          maxDate={maxDate}
          selected={selectedDate}
          band={departures ? bandOf(selectedDate) : null}
          preview={departures ? bandOf(hover) : null}
          onPreview={departures ? setHover : undefined}
          dayInfo={dayInfo}
          onSelect={(d) => choose({ kind: "date", date: d })}
          autoFocus={draft.kind === "date"}
        />

        {departures && ctx.status === "loading" && <p className="text-sm text-muted">{t("availability.checkingDates")}</p>}

        {trip && (
          <p data-ah-part="trip-length" className="text-sm font-medium text-fg">
            {[
              t.plural("duration.days", daysBetween(trip.start, trip.end) + 1),
              t.plural("availability.nights", daysBetween(trip.start, trip.end)),
              t("availability.endsOn", { date: formatDay(trip.end, locale) }),
            ].join(" · ")}
          </p>
        )}

        {config.legend && <Legend departures={departures} />}
      </div>

      {mode === "sheet" && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button type="button" className="ah-btn ah-btn-ghost" onClick={() => setDraft({ kind: "chip", id: def.defaultChip, auto: true })}>
            {t("availability.clear")}
          </button>
          <button
            type="button"
            className="ah-btn ah-btn-primary min-w-32"
            onClick={() => {
              ctx.setWhen(draft);
              onDone();
            }}
          >
            {t("availability.apply")}
          </button>
        </div>
      )}
    </div>
  );
}

function Legend({ departures }: { departures: boolean }) {
  const t = useT();
  return (
    <ul data-ah-part="legend" className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: "var(--ah-calendar-muted-text)" }}>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: "var(--ah-calendar-dot)" }} />
        {t("availability.legend.available")}
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="line-through">
          17
        </span>
        {t("availability.legend.soldOut")}
      </li>
      {!departures && (
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block w-3" />
          {t("availability.legend.notChecked")}
        </li>
      )}
    </ul>
  );
}
