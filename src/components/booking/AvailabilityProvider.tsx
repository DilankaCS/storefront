"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { fetchAvailability, reserveOption } from "@/app/actions/availability";
import type { AvailabilityChip, AvailabilityDefinition } from "@/data/product-types";
import type { AvailabilityOption, PriceBasis } from "@/data/types";
import { addDays, eachDay, endOfMonth, isISODate, todayLocal, type ISODate } from "@/lib/dates";
import type { AvailabilityConfig } from "@/tenants/types";

/**
 * State of the availability step (docs/ux/availability.md), shared by the desktop booking card and the
 * mobile booking sheet so both always show the same selection. Data comes from the availability
 * service through server actions (seam 3); nothing here knows about the mock.
 */

export type When = { kind: "chip"; id: string } | { kind: "date"; date: ISODate };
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

export const optionTotal = (o: { price: { amount: number; basis: PriceBasis } }, participants: number) =>
  o.price.basis === "person" ? o.price.amount * participants : o.price.amount;

type Ctx = {
  def: AvailabilityDefinition;
  config: AvailabilityConfig;
  product: AvailabilityProduct;
  /** null until mounted (dates depend on the visitor's clock). */
  today: ISODate | null;
  maxDate: ISODate | null;
  when: When;
  setWhen: (w: When) => void;
  participants: number;
  setParticipants: (n: number) => void;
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
  /** Day whose times are shown (slots). */
  activeDay: ISODate | null;
  setActiveDay: (d: ISODate) => void;
  reserve: ReserveState;
  hint: boolean;
  /** Returns "needsSelection" so the calling view can move focus to its results. */
  continueBooking: () => Promise<"needsSelection" | "done">;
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
  prefill,
  children,
}: {
  def: AvailabilityDefinition;
  config: AvailabilityConfig;
  product: AvailabilityProduct;
  prefill: { from?: string; guests?: string };
  children: ReactNode;
}) {
  const router = useRouter();
  // The visitor's "today" is only known in the browser (null during SSR), so SSR and hydration stay identical.
  const today = useSyncExternalStore(noopSubscribe, todayLocal, () => null);
  const [whenState, setWhenState] = useState<When>(() =>
    isISODate(prefill.from) ? { kind: "date", date: prefill.from } : { kind: "chip", id: def.defaultChip },
  );
  const [participants, setParticipantsState] = useState(() => {
    const n = Number.parseInt(prefill.guests ?? "", 10);
    return Number.isFinite(n) ? Math.min(def.participants.max, Math.max(def.participants.min, n)) : Math.max(def.participants.min, Math.min(2, def.participants.max));
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeDayState, setActiveDayState] = useState<ISODate | null>(null);
  const [cache, setCache] = useState<Cache>({ byDate: {}, checked: {}, open: {} });
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [reserve, setReserve] = useState<ReserveState>({ status: "idle" });
  const [hint, setHint] = useState(false);
  const request = useRef(0);
  const touched = useRef(false);

  // A prefilled date in the past falls back to the default chip.
  const when = useMemo<When>(
    () => (today && whenState.kind === "date" && whenState.date < today ? { kind: "chip", id: def.defaultChip } : whenState),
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

  /** The day whose times are shown: the tapped tile, else the chosen date, else the first open day. */
  const activeDay = useMemo(() => {
    if (!stripDays.length) return null;
    if (activeDayState && stripDays.includes(activeDayState)) return activeDayState;
    if (when.kind === "date") return when.date;
    return stripDays.find((d) => (cache.byDate[d] ?? []).some((o) => !o.soldOut)) ?? stripDays[0];
  }, [stripDays, activeDayState, when, cache.byDate]);

  // Selection is derived. Packages default to the chosen (or first open) departure so the trip card and
  // total show straight away; anything that no longer fits the group size is simply not selected.
  const selected = useMemo(() => {
    let found: AvailabilityOption | undefined;
    if (selectedId) {
      const date = selectedId.split("|")[1];
      found = (cache.byDate[date] ?? []).find((o) => o.id === selectedId) ?? (reserve.status === "failed" ? reserve.alternatives.find((o) => o.id === selectedId) : undefined);
    } else if (def.mode === "departures" && today && reserve.status !== "failed") {
      const w = windowOf(when, today);
      const candidates = eachDay(w.from, w.to).flatMap((d) => cache.byDate[d] ?? []);
      found = (w.limit ? candidates.slice(0, w.limit) : candidates).find((o) => isBookable(o, participants));
    }
    return found && isBookable(found, participants) ? found : null;
  }, [def.mode, today, when, windowOf, selectedId, cache.byDate, reserve, participants]);

  // Keep the URL in step (refresh / share / Back keep the choice). Unknown params are left alone.
  useEffect(() => {
    if (!touched.current) return;
    const url = new URL(window.location.href);
    if (when.kind === "date") url.searchParams.set("from", when.date);
    else url.searchParams.delete("from");
    url.searchParams.delete("to");
    url.searchParams.set("guests", String(participants));
    window.history.replaceState(window.history.state, "", url);
  }, [when, participants]);

  const setWhen = useCallback((w: When) => {
    touched.current = true;
    setWhenState(w);
    setActiveDayState(null);
    setSelectedId(null);
    setReserve({ status: "idle" });
    setHint(false);
  }, []);

  const setParticipants = useCallback(
    (n: number) => {
      touched.current = true;
      setParticipantsState(Math.min(def.participants.max, Math.max(def.participants.min, n)));
    },
    [def.participants.max, def.participants.min],
  );

  const select = useCallback((o: AvailabilityOption | null) => {
    setSelectedId(o?.id ?? null);
    setHint(false);
    if (o) setReserve((r) => (r.status === "failed" && r.failedId !== o.id ? r : { status: "idle" }));
  }, []);

  const continueBooking = useCallback(async () => {
    if (!selected) {
      setHint(true);
      return "needsSelection" as const;
    }
    setReserve({ status: "pending" });
    try {
      const result = await reserveOption({ tenant: product.tenant, slug: product.slug, optionId: selected.id, participants });
      if (result.ok) {
        const params = new URLSearchParams({ product: product.slug, option: selected.id, guests: String(participants) });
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
  }, [selected, participants, product.tenant, product.slug, router]);

  const value: Ctx = {
    def,
    config,
    product,
    today,
    maxDate,
    when,
    setWhen,
    participants,
    setParticipants,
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
    activeDay,
    setActiveDay: (d: ISODate) => {
      setActiveDayState(d);
      setHint(false);
    },
    reserve,
    hint,
    continueBooking,
  };

  return <AvailabilityContext.Provider value={value}>{children}</AvailabilityContext.Provider>;
}
