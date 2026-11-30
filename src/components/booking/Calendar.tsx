"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import type { DictKey } from "@/i18n/en";
import { useT, useTenantLocale } from "@/i18n/client";
import { addDays, addMonths, endOfMonth, firstDayOfWeek, formatLongDate, formatMonth, startOfMonth, weekday, weekdayNames, type ISODate } from "@/lib/dates";

export type DayInfo = {
  selectable: boolean;
  mark: "available" | "soldOut" | null;
  /** Screen-reader status, e.g. "availability.day.available" ({date}). */
  label: DictKey;
};

export type Band = { start: ISODate; end: ISODate };

/**
 * Month grid(s) for the "When" panel (APG date-grid pattern): roving tabindex, arrows move by day/week,
 * Home/End to week start/end, PageUp/PageDown by month. Days that can't be picked stay focusable
 * (aria-disabled) so keyboard users can still read them.
 * Look: --ah-calendar-* tokens.
 */
export function Calendar({
  months,
  today,
  maxDate,
  selected,
  band,
  preview,
  onPreview,
  dayInfo,
  onSelect,
  autoFocus = false,
}: {
  months: number;
  today: ISODate;
  maxDate: ISODate;
  selected: ISODate | null;
  /** Selected trip (packages). */
  band?: Band | null;
  /** Trip preview while hovering / focusing a start day (packages). */
  preview?: Band | null;
  onPreview?: (d: ISODate | null) => void;
  dayInfo: (d: ISODate) => DayInfo;
  onSelect: (d: ISODate) => void;
  autoFocus?: boolean;
}) {
  const t = useT();
  const { locale } = useTenantLocale();
  const firstDay = firstDayOfWeek(locale) % 7; // 0 = Sunday
  const names = weekdayNames(locale, firstDay);
  const [focused, setFocused] = useState<ISODate>(() => (selected && selected >= today ? selected : today));
  const [viewStart, setViewStart] = useState<ISODate>(() => startOfMonth(focused));
  const moved = useRef(autoFocus);
  const root = useRef<HTMLDivElement>(null);

  const lastVisible = addMonths(viewStart, months - 1);
  const canPrev = viewStart > startOfMonth(today);
  const canNext = lastVisible < startOfMonth(maxDate);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [focused, viewStart]);

  const move = (d: ISODate) => {
    const next = d < today ? today : d > maxDate ? maxDate : d;
    moved.current = true;
    setFocused(next);
    if (next < viewStart) setViewStart(startOfMonth(next));
    else if (next > endOfMonth(lastVisible)) setViewStart(addMonths(startOfMonth(next), -(months - 1)));
    onPreview?.(next);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const offset = (weekday(focused) - firstDay + 7) % 7;
    const keys: Record<string, () => ISODate> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -offset),
      End: () => addDays(focused, 6 - offset),
      PageUp: () => addMonthsKeepDay(focused, -1),
      PageDown: () => addMonthsKeepDay(focused, 1),
    };
    const fn = keys[e.key];
    if (!fn) return;
    e.preventDefault();
    move(fn());
  };

  const shownBand = preview ?? band ?? null;

  const page = (dir: -1 | 1) => {
    const start = addMonths(viewStart, dir);
    setViewStart(start);
    const inView = focused >= start && focused <= endOfMonth(addMonths(start, months - 1));
    if (!inView) setFocused(start < today ? today : start);
  };

  return (
    <div data-ah="calendar" ref={root} className="relative">
      <button type="button" className="ah-icon-btn absolute left-0 top-0 z-10 disabled:cursor-not-allowed disabled:opacity-40" aria-label={t("availability.prevMonth")} disabled={!canPrev} onClick={() => page(-1)}>
        <ChevronLeftIcon />
      </button>
      <button type="button" className="ah-icon-btn absolute right-0 top-0 z-10 disabled:cursor-not-allowed disabled:opacity-40" aria-label={t("availability.nextMonth")} disabled={!canNext} onClick={() => page(1)}>
        <ChevronRightIcon />
      </button>
      <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${months}, minmax(0, 1fr))` }} onMouseLeave={() => onPreview?.(null)}>
        {Array.from({ length: months }, (_, i) => (
          <Month
            key={i}
            month={addMonths(viewStart, i)}
            firstDay={firstDay}
            names={names}
            today={today}
            maxDate={maxDate}
            focused={focused}
            selected={selected}
            band={shownBand}
            dayInfo={dayInfo}
            locale={locale}
            onKeyDown={onKeyDown}
            onPick={(d) => {
              setFocused(d);
              onSelect(d);
            }}
            onHover={(d) => onPreview?.(d)}
          />
        ))}
      </div>
    </div>
  );
}

function addMonthsKeepDay(d: ISODate, n: number): ISODate {
  const first = addMonths(d, n);
  const day = Math.min(Number(d.slice(8, 10)), Number(endOfMonth(first).slice(8, 10)));
  return `${first.slice(0, 8)}${String(day).padStart(2, "0")}`;
}

function Month({
  month,
  firstDay,
  names,
  today,
  maxDate,
  focused,
  selected,
  band,
  dayInfo,
  locale,
  onKeyDown,
  onPick,
  onHover,
}: {
  month: ISODate;
  firstDay: number;
  names: { short: string; long: string }[];
  today: ISODate;
  maxDate: ISODate;
  focused: ISODate;
  selected: ISODate | null;
  band: Band | null;
  dayInfo: (d: ISODate) => DayInfo;
  locale: string;
  onKeyDown: (e: KeyboardEvent) => void;
  onPick: (d: ISODate) => void;
  onHover: (d: ISODate) => void;
}) {
  const t = useT();
  const titleId = useId();
  const lead = (weekday(month) - firstDay + 7) % 7;
  const last = Number(endOfMonth(month).slice(8, 10));
  const cells: (ISODate | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: last }, (_, i) => addDays(month, i))];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  return (
    <div className="min-w-0">
      <p id={titleId} className="flex h-11 items-center justify-center font-semibold text-heading" aria-live="polite">
        {formatMonth(month, locale)}
      </p>
      <table role="grid" aria-labelledby={titleId} className="w-full table-fixed border-collapse" onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {names.map((n) => (
              <th key={n.long} scope="col" abbr={n.long} className="h-8 text-xs font-medium" style={{ color: "var(--ah-calendar-muted-text)" }}>
                {n.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={wi}>
              {week.map((d, di) => {
                if (!d) return <td key={di} role="gridcell" />;
                const outOfRange = d < today || d > maxDate;
                const info: DayInfo = outOfRange ? { selectable: false, mark: null, label: "availability.day.unavailable" } : dayInfo(d);
                const isSelected = d === selected || (!!band && (d === band.start || d === band.end));
                const inBand = !!band && d > band.start && d < band.end;
                const bandEdge = band && (d === band.start || d === band.end) && band.start !== band.end;
                const label = `${t(info.label, { date: formatLongDate(d, locale) })}${d === selected ? `, ${t("availability.day.selected")}` : ""}`;
                return (
                  <td
                    key={di}
                    role="gridcell"
                    aria-selected={d === selected}
                    className="p-0.5"
                    style={
                      inBand || bandEdge
                        ? {
                            background: "var(--ah-calendar-range-bg)",
                            borderRadius:
                              d === band?.start ? "var(--ah-calendar-day-radius) 0 0 var(--ah-calendar-day-radius)" : d === band?.end ? "0 var(--ah-calendar-day-radius) var(--ah-calendar-day-radius) 0" : undefined,
                          }
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      data-date={d}
                      data-ah-part="day"
                      tabIndex={d === focused ? 0 : -1}
                      aria-disabled={!info.selectable || undefined}
                      aria-label={label}
                      onClick={() => info.selectable && onPick(d)}
                      onMouseEnter={() => info.selectable && onHover(d)}
                      onFocus={() => info.selectable && onHover(d)}
                      className={`relative flex h-11 w-full items-center justify-center text-sm tabular-nums ${info.selectable ? "cursor-pointer font-semibold hover:underline" : "cursor-default"} ${info.mark === "soldOut" ? "line-through" : ""}`}
                      style={{
                        borderRadius: "var(--ah-calendar-day-radius)",
                        background: isSelected ? "var(--ah-calendar-selected-bg)" : undefined,
                        color: isSelected ? "var(--ah-calendar-selected-text)" : inBand ? "var(--ah-calendar-range-text)" : info.selectable ? "var(--ah-calendar-day-text)" : "var(--ah-calendar-muted-text)",
                        boxShadow: d === today && !isSelected ? "inset 0 0 0 1px var(--ah-calendar-today-ring)" : undefined,
                      }}
                    >
                      <span aria-hidden="true">{Number(d.slice(8, 10))}</span>
                      {info.mark === "available" && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full"
                          style={{ background: isSelected ? "var(--ah-calendar-selected-text)" : "var(--ah-calendar-dot)" }}
                        />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
