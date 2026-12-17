"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { fetchAvailability, reserveOption } from "@/app/actions/availability";
import type { AvailabilityChip, AvailabilityDefinition } from "@/data/product-types";
import type { AvailabilityOption, BookingQuestion, ParticipantBand, PriceBasis } from "@/data/types";
import { addDays, eachDay, endOfMonth, isISODate, todayLocal, type ISODate } from "@/lib/dates";
import { priceSelection } from "@/lib/pricing";
import type { AvailabilityConfig } from "@/tenants/types";

/**
 * State of the availability step (docs/ux/availability.md), shared by the desktop booking card and the
 * mobile booking sheet so both always show the same selection. Data comes from the availability
 * service through server actions (seam 3); nothing here knows about the mock.
 */

/** `auto`: the untouched default window. The field then shows a neutral "Pick a date" prompt and nothing is pre-selected. */
export type When = { kind: "chip"; id: string; auto?: boolean } | { kind: "date"; date: ISODate };
export type Status = "loading" | "ready" | "error";
export type ReserveState = { status: "idle" | "pending" | "error" } | { status: "failed"; failedId: string; alternatives: AvailabilityOption[] };

export type AvailabilityProduct = {
  tenant: string;
  slug: string;
  price: { amount: number; currency: string; basis: PriceBasis };
};

type Cache = { byDate: Record<ISODate, AvailabilityOption[]>; checked: Record<ISODate, true>; open: Record<ISODate, true> };

const YEAR = 365;
const noopSubscribe = () => () => {};

export function chipWindow(chip: AvailabilityChip, today: ISODate): { from: ISODate; to: ISODate; limit?: number } {
  switch (chip.range.kind) {
    case "days":
      return { from: today, to: addDays(today, chip.range.days - 1) };
    case "thisMonth":
      return { from: today, to: endOfMonth(today) };
    case "upcoming":
      return { from: today, to: addDays(today, YEAR), limit: chip.range.count };
  }
}

export const isBookable = (o: AvailabilityOption, participants: number) => !o.soldOut && (o.remaining === null || o.remaining >= participants);

/**
 * Prefill from the URL. `from` / `guests` come from entry links; the rest from "Edit" in the basket
 * (`option`, people per group, answers, and the basket line id to replace). Bad values are ignored.
 */
export type AvailabilityPrefill = {
  from?: string;
  guests?: string;
  option?: string;
  counts?: Record<string, string>;
  answers?: Record<string, string>;
  edit?: string;
};

/** The product's participant groups, limits and questions, with defaults applied (resolved on the server). */
export type ResolvedBooking = { bands: ParticipantBand[]; minTotal: number; maxTotal: number; questions: BookingQuestion[] };

export type Hint = null | "selection" | "questions";

type Ctx = {
  def: AvailabilityDefinition;
  config: AvailabilityConfig;
  product: AvailabilityProduct;
  /** null until mounted (dates depend on the visitor's clock). */
  today: ISODate | null;
  maxDate: ISODate | null;
  when: When;
  setWhen: (w: When) => void;
  booking: ResolvedBooking;
  /** People per participant group. */
  counts: Record<string, number>;
  setCount: (bandId: string, n: number) => void;
  canAdd: (bandId: string) => boolean;
  canRemove: (bandId: string) => boolean;
  /** Everyone in the group. */
  totalPeople: number;
  /** Places needed (groups with takesSpot: false, e.g. lap infants, don't count). */
  participants: number;
  /** Honest total for an option with the current group: per-group prices, or the flat group/unit price. */
  totalFor: (o: { price: { amount: number; basis: PriceBasis } }) => number;
  answers: Record<string, string>;
  setAnswer: (questionId: string, optionId: string) => void;
  /** First required question still unanswered, if any. */
  missingQuestion: BookingQuestion | null;
  selected: AvailabilityOption | null;
  select: (o: AvailabilityOption | null) => void;
  /** Status of the data behind the current "When". */
  status: Status;
  retry: () => void;
  isChecked: (d: ISODate) => boolean;
  optionsOn: (d: ISODate) => AvailabilityOption[];
  /** Options in the current window (chip) or on the chosen date. */
  windowOptions: () => AvailabilityOption[];
  /** Nearest open dates before / after the current window, from what has been fetched. */
  nearest: () => ISODate[];
  nearestTo: (from: ISODate, to?: ISODate) => ISODate[];
  /** Days in the date strip (slots). */
  stripDays: ISODate[];
  /** True only when it's real: at least half of the days with tours (or the next departures) in the default
   *  window are full or down to 5 or fewer places. Drives the "Few spots left this week" label. */
  fillingUp: boolean;
  /** Day whose times are shown (slots). */
  activeDay: ISODate | null;
  setActiveDay: (d: ISODate) => void;
  reserve: ReserveState;
  hint: Hint;
  /** Tells the calling view where to move focus when something is missing. */
  continueBooking: () => Promise<"needsSelection" | "needsAnswers" | "done">;
};

const AvailabilityContext = createContext<Ctx | null>(null);

export function useAvailability(): Ctx {
  const ctx = useContext(AvailabilityContext);
  if (!ctx) throw new Error("useAvailability must be used inside <AvailabilityProvider>");
  return ctx;
}

export function AvailabilityProvider({
  def,
  config,
  product,
  booking,
  prefill,
  children,
}: {
  def: AvailabilityDefinition;
  config: AvailabilityConfig;
  product: AvailabilityProduct;
  booking: ResolvedBooking;
  prefill: AvailabilityPrefill;
  children: ReactNode;
}) {
  const router = useRouter();
  // The visitor's "today" is only known in the browser (null during SSR), so SSR and hydration stay identical.
  const today = useSyncExternalStore(noopSubscribe, todayLocal, () => null);
  const [whenState, setWhenState] = useState<When>(() =>
    isISODate(prefill.from) ? { kind: "date", date: prefill.from } : { kind: "chip", id: def.defaultChip, auto: true },
  );
  // Editing a basket line: its people per group (?n_<group>=), if they fit the limits.
  // Otherwise start with 2 in the first group (or ?guests=), every other group at its minimum.
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const fromBasket = Object.fromEntries(
      booking.bands.map((b) => {
        const n = Number.parseInt(prefill.counts?.[b.id] ?? "", 10);
        return [b.id, Number.isFinite(n) ? Math.max(b.min ?? 0, Math.min(b.max ?? Infinity, n)) : (b.min ?? 0)];
      }),
    );
    const sum = Object.values(fromBasket).reduce((a, n) => a + n, 0);
    if (prefill.counts && Object.keys(prefill.counts).length && sum >= booking.minTotal && sum <= booking.maxTotal) return fromBasket;
    const n = Number.parseInt(prefill.guests ?? "", 10);
    return Object.fromEntries(
      booking.bands.map((b, i) => {
        const min = b.min ?? 0;
        const max = Math.min(b.max ?? Infinity, booking.maxTotal);
        return [b.id, i === 0 ? Math.max(min, Math.max(booking.minTotal, Math.min(max, Number.isFinite(n) ? n : 2))) : min];
      }),
    );
  });
  // Editing: the line's answers (?q_<question>=), only ones that exist on this product.
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      booking.questions.flatMap((q) => {
        const a = prefill.answers?.[q.id];
        return a && q.options.some((o) => o.id === a) ? [[q.id, a]] : [];
      }),
    ),
  );
  const totalPeople = booking.bands.reduce((sum, b) => sum + (counts[b.id] ?? 0), 0);
  const participants = booking.bands.reduce((sum, b) => sum + (b.takesSpot === false ? 0 : (counts[b.id] ?? 0)), 0);
  // Editing: the line's option, when it's on the prefilled date (it is then shown and selected once loaded).
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    prefill.option && isISODate(prefill.from) && prefill.option.split("|")[1] === prefill.from ? prefill.option : null,
  );
  const [activeDayState, setActiveDayState] = useState<ISODate | null>(null);
  const [cache, setCache] = useState<Cache>({ byDate: {}, checked: {}, open: {} });
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [reserve, setReserve] = useState<ReserveState>({ status: "idle" });
  const [hint, setHint] = useState<Hint>(null);
  const request = useRef(0);
  const touched = useRef(false);

  // A prefilled date in the past falls back to the default chip.
  const when = useMemo<When>(
    () => (today && whenState.kind === "date" && whenState.date < today ? { kind: "chip", id: def.defaultChip, auto: true } : whenState),
    [today, whenState, def.defaultChip],
  );

  const maxDate = today ? addDays(today, YEAR) : null;
  const chipById = useCallback((id: string) => def.chips.find((c) => c.id === id) ?? def.chips[0], [def.chips]);

  /**
   * The days (slots) or departures the date strip shows.
   * - chip: its window.
   * - date, slots: a week around it (3 days before where possible), so nearby days are one tap away.
   * - date, departures: the next departures from that date.
   */
  const windowOf = useCallback(
    (w: When, now: ISODate): { from: ISODate; to: ISODate; limit?: number } => {
      if (w.kind === "chip") return chipWindow(chipById(w.id), now);
      if (def.mode === "departures") return { from: w.date, to: addDays(now, YEAR), limit: 6 };
      const back = addDays(w.date, -3);
      const from = back < now ? now : back;
      return { from, to: addDays(from, 6) };
    },
    [chipById, def.mode],
  );

  /** One fetch covers every chip, so switching chips is instant. Dates outside it are fetched one by one. */
  const initialWindow = useCallback(
    (now: ISODate) => ({ from: now, to: def.chips.map((c) => chipWindow(c, now).to).reduce((a, b) => (b > a ? b : a), now) }),
    [def.chips],
  );

  const isChecked = useCallback((d: ISODate) => !!cache.checked[d], [cache.checked]);
  const allChecked = (from: ISODate, to: ISODate) => eachDay(from, to).every((d) => cache.checked[d]);

  const current = today ? windowOf(when, today) : null;
  const target = !today || !current || allChecked(current.from, current.to) ? null : when.kind === "chip" ? initialWindow(today) : current;
  const targetKey = target ? `${target.from}|${target.to}` : null;

  useEffect(() => {
    if (!target || !today) return;
    const id = ++request.current;
    fetchAvailability({ tenant: product.tenant, slug: product.slug, from: target.from, to: target.to, today })
      .then((result) => {
        setCache((c) => {
          const byDate = { ...c.byDate };
          const checked = { ...c.checked };
          const open = { ...c.open };
          for (const d of eachDay(result.from, result.to)) {
            byDate[d] = result.options.filter((o) => o.date === d);
            checked[d] = true;
            if (byDate[d].some((o) => !o.soldOut)) open[d] = true;
          }
          for (const d of result.nearest) open[d] = true;
          return { byDate, checked, open };
        });
        if (id === request.current) setFailedKey(null);
      })
      .catch(() => {
        if (id === request.current) setFailedKey(`${target.from}|${target.to}`);
      });
    // targetKey captures target; attempt re-runs on Retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, attempt, today, product.tenant, product.slug]);

  const status: Status = !today ? "loading" : !target ? "ready" : failedKey === targetKey ? "error" : "loading";

  const optionsOn = useCallback((d: ISODate) => cache.byDate[d] ?? [], [cache.byDate]);

  const windowOptions = useCallback(() => {
    if (!today) return [];
    const w = windowOf(when, today);
    const all = eachDay(w.from, w.to).flatMap((d) => cache.byDate[d] ?? []);
    return "limit" in w && w.limit ? all.slice(0, w.limit) : all;
  }, [today, when, windowOf, cache.byDate]);

  /** Nearest open dates before / after a range (or a single day), from what has been fetched. */
  const nearestTo = useCallback(
    (from: ISODate, to: ISODate = from) => {
      if (!today) return [];
      const open = Object.keys(cache.open).sort();
      const before = open.filter((d) => d < from && d >= today).pop();
      const after = open.find((d) => d > to);
      return [before, after].filter((d): d is ISODate => !!d);
    },
    [today, cache.open],
  );

  const nearest = useCallback(() => {
    if (!today) return [];
    const w = windowOf(when, today);
    return nearestTo(w.from, w.to);
  }, [today, when, windowOf, nearestTo]);

  /** Days in the strip (slots mode only). */
  const stripDays = useMemo(() => {
    if (!today || def.mode !== "slots") return [];
    const w = windowOf(when, today);
    return eachDay(w.from, w.to);
  }, [today, def.mode, when, windowOf]);

  /** The day whose times are shown: the tapped tile, else the chosen date, else none (neutral start). */
  const activeDay = useMemo(() => {
    if (!stripDays.length) return null;
    if (activeDayState && stripDays.includes(activeDayState)) return activeDayState;
    if (when.kind === "date") return when.date;
    // No day is picked for the traveller: the strip waits for a tap.
    return null;
  }, [stripDays, activeDayState, when]);

  const fillingUp = useMemo(() => {
    if (!today || !config.remaining || status !== "ready") return false;
    const low = (o: AvailabilityOption) => o.soldOut || (o.remaining !== null && o.remaining <= 5);
    let groups: AvailabilityOption[][];
    if (def.mode === "departures") {
      groups = windowOptions().map((o) => [o]);
    } else {
      groups = stripDays.map((d) => cache.byDate[d] ?? []).filter((opts) => opts.length > 0);
    }
    if (!groups.length || !groups.some((g) => g.some((o) => !o.soldOut))) return false;
    const lowCount = groups.filter((g) => g.every(low)).length;
    return lowCount / groups.length >= 0.5;
  }, [today, config.remaining, status, def.mode, windowOptions, stripDays, cache.byDate]);

  // Selection is derived and never guessed for the traveller: only what they picked, or (packages) the
  // departure on the start date they picked. Anything that no longer fits the group size is not selected.
  const selected = useMemo(() => {
    let found: AvailabilityOption | undefined;
    if (selectedId) {
      const date = selectedId.split("|")[1];
      found = (cache.byDate[date] ?? []).find((o) => o.id === selectedId) ?? (reserve.status === "failed" ? reserve.alternatives.find((o) => o.id === selectedId) : undefined);
    } else if (def.mode === "departures" && when.kind === "date" && reserve.status !== "failed") {
      found = (cache.byDate[when.date] ?? []).find((o) => o.end);
    }
    return found && isBookable(found, participants) ? found : null;
  }, [def.mode, when, selectedId, cache.byDate, reserve, participants]);

  // Keep the URL in step (refresh / share / Back keep the choice). Unknown params are left alone.
  useEffect(() => {
    if (!touched.current) return;
    const url = new URL(window.location.href);
    if (when.kind === "date") url.searchParams.set("from", when.date);
    else url.searchParams.delete("from");
    url.searchParams.delete("to");
    url.searchParams.set("guests", String(totalPeople));
    window.history.replaceState(window.history.state, "", url);
  }, [when, totalPeople]);

  const setWhen = useCallback((w: When) => {
    touched.current = true;
    setWhenState(w);
    setActiveDayState(null);
    setSelectedId(null);
    setReserve({ status: "idle" });
    setHint(null);
  }, []);

  const bandById = useCallback((id: string) => booking.bands.find((b) => b.id === id), [booking.bands]);

  const canAdd = useCallback(
    (id: string) => {
      const b = bandById(id);
      return !!b && (counts[id] ?? 0) < (b.max ?? Infinity) && totalPeople < booking.maxTotal;
    },
    [bandById, counts, totalPeople, booking.maxTotal],
  );

  const canRemove = useCallback(
    (id: string) => {
      const b = bandById(id);
      return !!b && (counts[id] ?? 0) > (b.min ?? 0) && totalPeople > booking.minTotal;
    },
    [bandById, counts, totalPeople, booking.minTotal],
  );

  const setCount = useCallback(
    (id: string, n: number) => {
      const current = counts[id] ?? 0;
      if ((n > current && !canAdd(id)) || (n < current && !canRemove(id))) return;
      touched.current = true;
      setCounts((c) => ({ ...c, [id]: n }));
    },
    [counts, canAdd, canRemove],
  );

  const totalFor = useCallback(
    // Shared with the basket, so the basket line shows exactly this total.
    (o: { price: { amount: number; basis: PriceBasis } }) =>
      priceSelection({ option: o.price, basePrice: product.price.amount, bands: booking.bands, counts }).total,
    [booking.bands, counts, product.price.amount],
  );

  const missingQuestion = booking.questions.find((q) => q.required && !answers[q.id]) ?? null;

  const setAnswer = useCallback((questionId: string, optionId: string) => {
    setAnswers((a) => ({ ...a, [questionId]: optionId }));
    setHint((h) => (h === "questions" ? null : h));
  }, []);

  const select = useCallback((o: AvailabilityOption | null) => {
    setSelectedId(o?.id ?? null);
    setHint(null);
    if (o) setReserve((r) => (r.status === "failed" && r.failedId !== o.id ? r : { status: "idle" }));
  }, []);

  const continueBooking = useCallback(async () => {
    if (!selected) {
      setHint("selection");
      return "needsSelection" as const;
    }
    if (missingQuestion) {
      setHint("questions");
      return "needsAnswers" as const;
    }
    setReserve({ status: "pending" });
    try {
      const result = await reserveOption({ tenant: product.tenant, slug: product.slug, optionId: selected.id, participants });
      if (result.ok) {
        const params = new URLSearchParams({ product: product.slug, option: selected.id });
        for (const b of booking.bands) if (counts[b.id]) params.set(`n_${b.id}`, String(counts[b.id]));
        for (const [q, a] of Object.entries(answers)) params.set(`q_${q}`, a);
        // Editing a basket line: the basket replaces that line instead of adding a new one.
        if (prefill.edit) params.set("edit", prefill.edit);
        router.push(`/${product.tenant}/basket?${params}`);
        setReserve({ status: "idle" });
        return "done" as const;
      }
      // Someone else got there first: mark it sold out and offer what is still free.
      setCache((c) => ({
        ...c,
        byDate: { ...c.byDate, [selected.date]: (c.byDate[selected.date] ?? []).map((o) => (o.id === selected.id ? { ...o, soldOut: true, remaining: 0 } : o)) },
      }));
      setSelectedId(null);
      setReserve({ status: "failed", failedId: selected.id, alternatives: result.alternatives });
    } catch {
      setReserve({ status: "error" });
    }
    return "done" as const;
  }, [selected, missingQuestion, participants, product.tenant, product.slug, router, booking.bands, counts, answers, prefill.edit]);

  const value: Ctx = {
    def,
    config,
    product,
    today,
    maxDate,
    when,
    setWhen,
    booking,
    counts,
    setCount,
    canAdd,
    canRemove,
    totalPeople,
    participants,
    totalFor,
    answers,
    setAnswer,
    missingQuestion,
    selected,
    select,
    status,
    retry: () => setAttempt((a) => a + 1),
    isChecked,
    optionsOn,
    windowOptions,
    nearest,
    nearestTo,
    stripDays,
    fillingUp,
    activeDay,
    setActiveDay: (d: ISODate) => {
      setActiveDayState(d);
      setHint(null);
    },
    reserve,
    hint,
    continueBooking,
  };

  return <AvailabilityContext.Provider value={value}>{children}</AvailabilityContext.Provider>;
}
