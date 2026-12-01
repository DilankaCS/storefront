"use client";

import { forwardRef, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AlertIcon, CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import type { AvailabilityOption } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import { daysBetween, formatDateRange, formatDay, formatLongDate, formatMonthName, formatMonthShort, formatShortDate, formatWeekdayShort, type ISODate } from "@/lib/dates";
import { formatPrice, priceBasisKey, priceBasisShortKey } from "@/lib/format";
import { isBookable, useAvailability } from "./AvailabilityProvider";

/**
 * Results area of the availability step (docs/ux/availability.md §4–6).
 * A horizontal date strip (day tiles, or departure tiles for packages) with the chosen tile highlighted;
 * below it only that day's start times, or the "Your trip" card. Plus loading / empty / error / just-booked.
 * Look: --ah-date-strip-*, --ah-slot-*, --ah-departure-card-*, --ah-availability-chip-* tokens.
 */
export const AvailabilityResults = forwardRef<HTMLDivElement, { onMoreDates: () => void }>(function AvailabilityResults({ onMoreDates }, ref) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const { def, when, today, status } = ctx;
  const departures = def.mode === "departures";

  let statusText = "";
  let body: ReactNode;
  // Neutral start: no strip yet, but the next real open dates as one-tap shortcuts, so it's clear this is
  // where you book and what to do next. Nothing is picked for the traveller.
  if (when.kind === "chip" && when.auto) {
    statusText = "";
    body = today && status === "ready" ? <NextAvailable /> : null;
  } else if (!today || status === "loading") {
    statusText = t("availability.loading");
    body = <Skeleton wide={departures} />;
  } else if (status === "error") {
    statusText = t("availability.error");
    body = (
      <div data-ah-part="error" className="flex flex-col items-start gap-3 rounded-control bg-surface-muted p-4">
        <p className="flex items-center gap-2 font-semibold text-heading">
          <AlertIcon className="shrink-0 text-danger" />
          {t("availability.error")}
        </p>
        <button type="button" className="ah-btn ah-btn-secondary" onClick={ctx.retry}>
          {t("availability.retry")}
        </button>
      </div>
    );
  } else if (departures) {
    const chip = when.kind === "chip" ? (def.chips.find((c) => c.id === when.id) ?? def.chips[0]) : null;
    statusText = chip ? t(chip.heading) : t("availability.yourTrip");
    const emptyText = chip?.range.kind === "thisMonth" ? t("availability.empty.month", { month: formatMonthName(today, locale) }) : t("availability.empty.upcoming");
    body = <Departures emptyText={emptyText} onMoreDates={onMoreDates} />;
  } else {
    statusText = ctx.activeDay ? t("availability.timesOn", { date: formatDay(ctx.activeDay, locale) }) : t("availability.pickDay");
    body = <Days onMoreDates={onMoreDates} />;
  }

  return (
    <div ref={ref} tabIndex={-1} data-ah="availability-results" aria-busy={status === "loading"} className="flex min-w-0 flex-col gap-4 outline-none">
      <p className="sr-only" aria-live="polite">
        {statusText}
      </p>
      <JustBooked />
      {body}
    </div>
  );
});

function Skeleton({ wide }: { wide: boolean }) {
  return (
    <div data-ah-part="loading" aria-hidden="true" className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-20 shrink-0 animate-pulse rounded-control bg-surface-muted ${wide ? "w-32" : "w-16"}`} />
        ))}
      </div>
      <div className="h-4 w-36 animate-pulse rounded-control bg-surface-muted" />
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-control bg-surface-muted" />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ strip */

type Tile = { key: string; selected: boolean; disabled?: boolean; label: string; onSelect: () => void; content: ReactNode };

/**
 * A row of tiles that behaves as a radio group (one tab stop, arrows move and select) and scrolls
 * sideways. Arrow buttons appear when there is more to see, so it works without a touchpad.
 */
function TileStrip({ label, tiles, tileClass, onMoreDates }: { label: string; tiles: Tile[]; tileClass: string; onMoreDates: () => void }) {
  const t = useT();
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const selectedIndex = tiles.findIndex((x) => x.selected);
  const focusIndex = selectedIndex >= 0 ? selectedIndex : Math.max(0, tiles.findIndex((x) => !x.disabled));

  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft > 4, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep the chosen tile in view.
  useEffect(() => {
    scroller.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selectedIndex]);

  const scrollBy = (dir: -1 | 1) => {
    const el = scroller.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    const jump = e.key === "Home" ? "first" : e.key === "End" ? "last" : null;
    if (!step && !jump) return;
    e.preventDefault();
    const order = tiles.map((_, k) => k).filter((k) => !tiles[k].disabled);
    if (!order.length) return;
    let next: number;
    if (jump === "first") next = order[0];
    else if (jump === "last") next = order[order.length - 1];
    else {
      const pos = order.indexOf(i);
      next = order[(pos + step + order.length) % order.length];
    }
    tiles[next].onSelect();
    scroller.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div data-ah="date-strip" className="relative">
      <div ref={scroller} onScroll={measure} role="radiogroup" aria-label={label} className="-m-1.5 flex snap-x gap-2 overflow-x-auto p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tiles.map((tile, i) => (
          <button
            key={tile.key}
            type="button"
            role="radio"
            aria-checked={tile.selected}
            aria-label={tile.label}
            disabled={tile.disabled}
            tabIndex={i === focusIndex ? 0 : -1}
            onClick={tile.onSelect}
            onKeyDown={(e) => onKeyDown(e, i)}
            data-ah-part="tile"
            className={`flex shrink-0 snap-start flex-col items-center justify-center gap-0.5 border px-1.5 py-2 text-center ${tileClass} ${tile.disabled ? "cursor-not-allowed" : "cursor-pointer"} ${tile.selected ? "border-2" : ""}`}
            style={{
              borderRadius: "var(--ah-date-strip-radius)",
              background: tile.selected ? "var(--ah-date-strip-selected-bg)" : "var(--ah-date-strip-bg)",
              color: tile.selected ? "var(--ah-date-strip-selected-text)" : tile.disabled ? "var(--ah-date-strip-muted-text)" : "var(--ah-date-strip-text)",
              borderColor: tile.selected ? "var(--ah-date-strip-selected-border)" : "var(--ah-date-strip-border)",
              borderStyle: tile.disabled ? "dashed" : "solid",
            }}
          >
            {tile.content}
          </button>
        ))}
        <button
          type="button"
          onClick={onMoreDates}
          data-ah-part="more-dates"
          className={`flex shrink-0 snap-start flex-col items-center justify-center gap-1 border border-dashed px-1.5 py-2 text-xs font-semibold ${tileClass}`}
          style={{ borderRadius: "var(--ah-date-strip-radius)", borderColor: "var(--ah-date-strip-border)", color: "var(--ah-date-strip-text)" }}
        >
          <CalendarIcon size={20} />
          {t("availability.moreDates")}
        </button>
      </div>
      {/* Scroll arrows sit inside the row over a fade, so they never cover a tile's text or overflow the card. */}
      {edges.start && (
        <div className="pointer-events-none absolute -inset-y-1.5 -left-1.5 flex w-14 items-center justify-start" style={{ background: "linear-gradient(to right, var(--ah-date-strip-fade) 45%, transparent)" }}>
          <button type="button" tabIndex={-1} aria-label={t("availability.earlier")} onClick={() => scrollBy(-1)} className="pointer-events-auto inline-flex size-11 items-center justify-center rounded-full">
            <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-full border border-line bg-surface text-fg shadow-card">
              <ChevronLeftIcon size={18} />
            </span>
          </button>
        </div>
      )}
      {edges.end && (
        <div className="pointer-events-none absolute -inset-y-1.5 -right-1.5 flex w-14 items-center justify-end" style={{ background: "linear-gradient(to left, var(--ah-date-strip-fade) 45%, transparent)" }}>
          <button type="button" tabIndex={-1} aria-label={t("availability.later")} onClick={() => scrollBy(1)} className="pointer-events-auto inline-flex size-11 items-center justify-center rounded-full">
            <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-full border border-line bg-surface text-fg shadow-card">
              <ChevronRightIcon size={18} />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ slots (activities) */

function Days({ onMoreDates }: { onMoreDates: () => void }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const day = ctx.activeDay;

  const tiles: Tile[] = ctx.stripDays.map((d) => {
    const options = ctx.optionsOn(d);
    const open = options.some((o) => !o.soldOut);
    const checked = ctx.isChecked(d);
    // "Few left": every open slot that day has 5 or fewer places (a real number), shown in the tile's status line.
    const openOptions = options.filter((o) => !o.soldOut);
    const few = ctx.config.remaining && openOptions.length > 0 && openOptions.every((o) => o.remaining !== null && o.remaining <= 5);
    const state = !checked ? "notChecked" : open ? (few ? "fewLeft" : "available") : options.length ? "soldOut" : "closed";
    return {
      key: d,
      selected: d === day,
      label: t("availability.tileDay", { date: formatLongDate(d, locale), status: t(`availability.status.${state}`) }),
      onSelect: () => ctx.setActiveDay(d),
      content: (
        <>
          <span className="text-xs font-medium">{d === ctx.today ? t("availability.today") : formatWeekdayShort(d, locale)}</span>
          <span className={`text-xl font-bold leading-none tabular-nums ${state === "soldOut" || state === "closed" ? "line-through opacity-70" : ""}`}>{Number(d.slice(8, 10))}</span>
          <span className="text-xs">{formatMonthShort(d, locale)}</span>
          <span className="flex h-3.5 items-center text-[0.6875rem] font-medium leading-none">
            {state === "fewLeft" ? (
              <span className={d === day ? "" : "text-warning"}>{t("availability.fewLeft")}</span>
            ) : state === "available" ? (
              <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: d === day ? "currentColor" : "var(--ah-calendar-dot)" }} />
            ) : state === "soldOut" ? (
              t("availability.full")
            ) : state === "closed" ? (
              t("availability.closed")
            ) : null}
          </span>
        </>
      ),
    };
  });

  return (
    <>
      <TileStrip label={t("availability.chooseDay")} tiles={tiles} tileClass="min-h-20 w-16" onMoreDates={onMoreDates} />
      {day ? (
        <DaySlots date={day} />
      ) : (
        <p data-ah-part="prompt" className="text-sm text-muted">
          {t("availability.pickDay")}
        </p>
      )}
    </>
  );
}

function DaySlots({ date }: { date: ISODate }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const options = ctx.optionsOn(date);
  const open = options.filter((o) => !o.soldOut);

  if (!open.length) {
    const text = options.length ? t("availability.soldOutOn", { date: formatDay(date, locale) }) : t("availability.empty.date", { date: formatDay(date, locale) });
    return <Empty text={text} nearest={ctx.nearestTo(date)} label={t("availability.nearest")} />;
  }

  // Sold by rate (no start times)? A dropdown: names are long and there may be many.
  if (options.every((o) => !o.start && o.label)) return <RateSelect date={date} options={options} />;

  // One price for every time? Say it once in the header instead of on each button.
  // Not when participant groups show their own prices (Adults / Children): one "per person" figure would mislead.
  const first = options[0].price;
  const groupPrices = ctx.booking.bands.some((b) => b.price !== undefined);
  const uniform = !groupPrices && options.every((o) => o.price.amount === first.amount && o.price.basis === first.basis);

  return (
    <section data-ah-part="times" className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="text-sm font-semibold">{t("availability.timesOn", { date: formatDay(date, locale) })}</h3>
        {uniform && (
          <p className="text-sm text-muted">
            {formatPrice(first.amount, locale, first.currency)} {t(priceBasisKey[first.basis])}
          </p>
        )}
      </div>
      <SlotGrid options={options} showPrice={!uniform && !groupPrices} />
    </section>
  );
}

/**
 * Rates for one day as a native select: each option says its name, price and availability, so the
 * choice is made in one place. Sold-out or too-small rates stay listed but can't be picked.
 */
function RateSelect({ date, options }: { date: ISODate; options: AvailabilityOption[] }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const id = `rate-${date}`;
  const selected = options.find((o) => o.id === ctx.selected?.id);
  const noteFor = (o: AvailabilityOption) => {
    if (o.soldOut) return t("availability.soldOut");
    if (o.remaining !== null && o.remaining < ctx.participants) return t("availability.onlyLeft", { count: o.remaining });
    if (ctx.config.remaining && o.remaining !== null && o.remaining <= 5) return t("availability.left", { count: o.remaining });
    return null;
  };

  return (
    <section data-ah-part="rates" className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-heading">
        {t("availability.optionsOn", { date: formatDay(date, locale) })}
      </label>
      <select
        id={id}
        value={selected?.id ?? ""}
        onChange={(e) => ctx.select(options.find((o) => o.id === e.target.value) ?? null)}
        className="ah-select min-h-12 w-full"
        style={{ borderColor: "var(--ah-booking-field-border)", borderRadius: "var(--ah-booking-field-radius)", background: "var(--ah-booking-field-bg)", color: "var(--ah-booking-field-text)" }}
      >
        <option value="" disabled>
          {t("availability.chooseOption")}
        </option>
        {options.map((o) => {
          const note = noteFor(o);
          const price = `${formatPrice(o.price.amount, locale, o.price.currency)}${t(priceBasisShortKey[o.price.basis])}`;
          return (
            <option key={o.id} value={o.id} disabled={!isBookable(o, ctx.participants)}>
              {[o.label, price, note].filter(Boolean).join(" · ")}
            </option>
          );
        })}
      </select>
    </section>
  );
}

function SlotGrid({ options, showDate = false, showPrice = true }: { options: AvailabilityOption[]; showDate?: boolean; showPrice?: boolean }) {
  return (
    <ul className={`grid gap-2 ${showDate ? "grid-cols-2" : "grid-cols-3"}`}>
      {options.map((o) => (
        <li key={o.id}>
          <SlotButton option={o} showDate={showDate} showPrice={showPrice} />
        </li>
      ))}
    </ul>
  );
}

/** Availability note: sold out, too few places for the group, or a real low count. */
function useNote(o: AvailabilityOption, kind: "slot" | "departure") {
  const t = useT();
  const { participants, config } = useAvailability();
  if (o.soldOut) return { text: t("availability.soldOut"), tone: "muted" as const };
  if (o.remaining !== null && o.remaining < participants) return { text: t("availability.onlyLeft", { count: o.remaining }), tone: "muted" as const };
  if (config.remaining && o.remaining !== null && o.remaining <= 5) {
    return { text: kind === "slot" ? t("availability.left", { count: o.remaining }) : t.plural("availability.spotsLeft", o.remaining), tone: "warning" as const };
  }
  return null;
}

function SlotButton({ option: o, showDate, showPrice }: { option: AvailabilityOption; showDate: boolean; showPrice: boolean }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const note = useNote(o, "slot");
  const bookable = isBookable(o, ctx.participants);
  const selected = ctx.selected?.id === o.id;
  return (
    <button
      type="button"
      data-ah-part="slot"
      aria-label={[o.start ?? o.label, showDate ? formatDay(o.date, locale) : null, showPrice ? `${formatPrice(o.price.amount, locale, o.price.currency)} ${t(priceBasisKey[o.price.basis])}` : null, note?.text].filter(Boolean).join(", ")}
      aria-pressed={selected}
      disabled={!bookable}
      onClick={() => ctx.select(o)}
      className={`flex min-h-12 w-full flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-sm ${bookable ? "cursor-pointer" : "cursor-not-allowed"} ${selected ? "border-2" : "border"}`}
      style={{
        borderRadius: "var(--ah-slot-radius)",
        background: selected ? "var(--ah-slot-selected-bg)" : "var(--ah-slot-bg)",
        color: bookable ? (selected ? "var(--ah-slot-selected-text)" : "var(--ah-slot-text)") : "var(--ah-color-text-muted)",
        borderColor: selected ? "var(--ah-slot-selected-border)" : "var(--ah-slot-border)",
        borderStyle: bookable ? "solid" : "dashed",
      }}
    >
      {showDate && <span className="text-xs">{formatDay(o.date, locale)}</span>}
      <span className={`text-base font-semibold tabular-nums ${o.soldOut ? "line-through" : ""}`}>{o.start ?? o.label}</span>
      {showPrice && (
        <span className={o.soldOut ? "line-through" : ""}>
          {formatPrice(o.price.amount, locale, o.price.currency)}
          <span aria-hidden="true">{t(priceBasisShortKey[o.price.basis])}</span>
          <span className="sr-only"> {t(priceBasisKey[o.price.basis])}</span>
        </span>
      )}
      {note && <span className={`text-xs font-medium ${note.tone === "warning" ? "text-warning" : ""}`}>{note.text}</span>}
    </button>
  );
}

/* ------------------------------------------------------------------ departures (packages) */

function DateRange({ start, end }: { start: ISODate; end: ISODate }) {
  const t = useT();
  const { locale } = useTenantLocale();
  return (
    <>
      <span aria-hidden="true">
        {formatDay(start, locale)} → {formatDay(end, locale)}
      </span>
      <span className="sr-only">{t("availability.dateRange", { start: formatDay(start, locale), end: formatDay(end, locale) })}</span>
    </>
  );
}

function Departures({ emptyText, onMoreDates }: { emptyText: string; onMoreDates: () => void }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const options = ctx.windowOptions();

  if (!options.some((o) => !o.soldOut)) {
    return <Empty text={emptyText} nearest={ctx.nearest().slice(-1)} label={t("availability.nextDeparture")} />;
  }

  const tiles: Tile[] = options.map((o) => {
    const end = o.end ?? o.date;
    const bookable = isBookable(o, ctx.participants);
    const left = o.remaining !== null && ctx.config.remaining && o.remaining <= 5 && bookable;
    return {
      key: o.id,
      selected: ctx.selected?.id === o.id,
      disabled: !bookable,
      label: `${t("availability.dateRange", { start: formatLongDate(o.date, locale), end: formatLongDate(end, locale) })}, ${t("availability.from", { price: formatPrice(o.price.amount, locale, o.price.currency) })} ${t(priceBasisKey[o.price.basis])}${!bookable ? `, ${t("availability.soldOut")}` : ""}`,
      onSelect: () => ctx.select(o),
      content: (
        <>
          <span className="text-xs font-medium">{formatWeekdayShort(o.date, locale)}</span>
          <span className="text-base font-bold leading-tight">{formatShortDate(o.date, locale)}</span>
          <span className="text-xs">→ {formatDay(end, locale)}</span>
          <span className={`text-xs font-semibold ${o.soldOut ? "line-through" : ""}`}>
            {formatPrice(o.price.amount, locale, o.price.currency)}
            {t(priceBasisShortKey[o.price.basis])}
          </span>
          <span className="h-3.5 text-[0.6875rem] font-medium leading-none">{!bookable ? t("availability.full") : left ? t.plural("availability.spotsLeft", o.remaining ?? 0) : null}</span>
        </>
      ),
    };
  });

  return (
    <>
      <TileStrip label={t("availability.chooseDeparture")} tiles={tiles} tileClass="min-h-24 w-28" onMoreDates={onMoreDates} />
      {ctx.selected ? <TripCard option={ctx.selected} /> : <p data-ah-part="prompt" className="text-sm text-muted">{t("availability.pickDeparture")}</p>}
    </>
  );
}

function TripCard({ option: dep }: { option: AvailabilityOption }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const end = dep.end ?? dep.date;
  const days = daysBetween(dep.date, end) + 1;
  const note = dep.remaining !== null && ctx.config.remaining && dep.remaining <= 5 ? t.plural("availability.spotsLeft", dep.remaining) : null;
  return (
    <section
      data-ah-part="trip"
      className="flex flex-col gap-1.5 border p-4"
      style={{ borderRadius: "var(--ah-departure-card-radius)", background: "var(--ah-departure-card-selected-bg)", borderColor: "var(--ah-departure-card-selected-border)" }}
    >
      <h3 className="text-base font-semibold">{t("availability.yourTrip")}</h3>
      <p className="font-semibold">
        <DateRange start={dep.date} end={end} />
      </p>
      <p className="text-sm">
        {t.plural("duration.days", days)} / {t.plural("availability.nights", dep.nights ?? days - 1)}
      </p>
      <p className="text-sm">
        {t("availability.tripPrice", {
          price: formatPrice(dep.price.amount, locale, dep.price.currency),
          travellers: t.plural(ctx.def.participants.count, ctx.totalPeople),
          total: formatPrice(ctx.totalFor(dep), locale, dep.price.currency),
        })}
      </p>
      {note && <p className="text-sm font-medium text-warning">{note}</p>}
    </section>
  );
}

function DepartureRow({ option: o }: { option: AvailabilityOption }) {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const note = useNote(o, "departure");
  const bookable = isBookable(o, ctx.participants);
  const selected = ctx.selected?.id === o.id;
  const end = o.end ?? o.date;
  return (
    <button
      type="button"
      data-ah-part="departure"
      aria-pressed={selected}
      disabled={!bookable}
      onClick={() => ctx.select(o)}
      className={`flex w-full flex-col gap-1 p-3 text-left ${bookable ? "cursor-pointer" : "cursor-not-allowed"} ${selected ? "border-2" : "border"}`}
      style={{
        borderRadius: "var(--ah-departure-card-radius)",
        background: selected ? "var(--ah-departure-card-selected-bg)" : "var(--ah-departure-card-bg)",
        borderColor: selected ? "var(--ah-departure-card-selected-border)" : "var(--ah-departure-card-border)",
        color: bookable ? "var(--ah-color-text)" : "var(--ah-color-text-muted)",
      }}
    >
      <span className="font-semibold">
        <DateRange start={o.date} end={end} />
      </span>
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span>
          {t("availability.from", { price: formatPrice(o.price.amount, locale, o.price.currency) })}
          <span aria-hidden="true">{t(priceBasisShortKey[o.price.basis])}</span>
          <span className="sr-only"> {t(priceBasisKey[o.price.basis])}</span>
        </span>
        {note && <span className={`shrink-0 font-medium ${note.tone === "warning" ? "text-warning" : ""}`}>{note.text}</span>}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ shared states */

function Empty({ text, nearest, label }: { text: string; nearest: ISODate[]; label: string }) {
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  return (
    <div data-ah-part="empty" className="flex flex-col gap-3 rounded-control bg-surface-muted p-4">
      <p className="font-semibold text-heading">{text}</p>
      {nearest.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">{label}</span>
          {nearest.map((d) => (
            <button
              key={d}
              type="button"
              // A day already in the strip just becomes the chosen tile; others move the strip there.
              onClick={() => (ctx.stripDays.includes(d) ? ctx.setActiveDay(d) : ctx.setWhen({ kind: "date", date: d }))}
              className="min-h-11 border px-4 text-sm font-semibold"
              style={{ borderRadius: "var(--ah-availability-chip-radius)", background: "var(--ah-availability-chip-bg)", color: "var(--ah-availability-chip-text)", borderColor: "var(--ah-availability-chip-border)" }}
            >
              {formatDay(d, locale)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function JustBooked() {
  const t = useT();
  const { reserve, def } = useAvailability();
  if (reserve.status !== "failed") return null;
  return (
    <div role="alert" data-ah-part="just-booked" className="flex flex-col gap-3 rounded-control border border-line-strong bg-surface p-4">
      <p className="flex items-start gap-2 font-semibold text-heading">
        <AlertIcon className="mt-0.5 shrink-0 text-danger" />
        {t("availability.justBooked")}
      </p>
      {reserve.alternatives.length ? (
        <>
          <p className="text-sm text-muted">{t("availability.alternatives")}</p>
          {def.mode === "departures" ? (
            <ul className="flex flex-col gap-2">
              {reserve.alternatives.map((o) => (
                <li key={o.id}>
                  <DepartureRow option={o} />
                </li>
              ))}
            </ul>
          ) : (
            <SlotGrid options={reserve.alternatives} showDate />
          )}
        </>
      ) : (
        <p className="text-sm text-muted">{t("availability.noAlternatives")}</p>
      )}
    </div>
  );
}

/**
 * Neutral start: the first few real open dates (or departures) as chips. One tap picks the date and shows
 * its times; the date field above opens the full calendar. "Few left" only where it's true.
 */
function NextAvailable() {
  const t = useT();
  const { locale } = useTenantLocale();
  const ctx = useAvailability();
  const departures = ctx.def.mode === "departures";

  const picks: { date: ISODate; label: string; few: boolean }[] = departures
    ? ctx
        .windowOptions()
        .filter((o) => isBookable(o, ctx.participants))
        .slice(0, 3)
        .map((o) => ({ date: o.date, label: formatDateRange(o.date, o.end ?? o.date, locale), few: o.remaining !== null && o.remaining <= 5 }))
    : ctx.stripDays
        .map((d) => ({ d, open: ctx.optionsOn(d).filter((o) => isBookable(o, ctx.participants)) }))
        .filter((x) => x.open.length > 0)
        .slice(0, 3)
        .map(({ d, open }) => ({
          date: d,
          label: d === ctx.today ? `${t("availability.today")} ${formatShortDate(d, locale)}` : formatDay(d, locale),
          few: open.every((o) => o.remaining !== null && o.remaining <= 5),
        }));

  return (
    <section data-ah-part="next-available" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-heading">{t("availability.nextAvailable")}</h3>
      {picks.length ? (
        <ul className="flex flex-wrap gap-2">
          {picks.map((p) => (
            <li key={p.date}>
              <button
                type="button"
                onClick={() => ctx.setWhen({ kind: "date", date: p.date })}
                className="flex min-h-11 flex-col items-start justify-center border px-3 py-1.5 text-left text-sm font-semibold leading-tight"
                style={{ borderRadius: "var(--ah-availability-chip-radius)", background: "var(--ah-availability-chip-bg)", color: "var(--ah-availability-chip-text)", borderColor: "var(--ah-availability-chip-border)" }}
              >
                {p.label}
                {ctx.config.remaining && p.few && <span className="text-xs font-medium text-warning">{t("availability.fewLeft")}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t("availability.noneSoon")}</p>
      )}
    </section>
  );
}
