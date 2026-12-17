/**
 * Calendar-date helpers. Dates are plain "YYYY-MM-DD" strings (local to the product), so they never
 * shift across time zones. All maths runs in UTC on those strings.
 */
export type ISODate = string;

const toUTC = (d: ISODate) => {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
};
const fromUTC = (date: Date): ISODate => date.toISOString().slice(0, 10);

export const isISODate = (v: unknown): v is ISODate => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(toUTC(v).getTime());

/** Today in the visitor's time zone. */
export function todayLocal(): ISODate {
  const now = new Date();
  return fromUTC(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function addDays(d: ISODate, n: number): ISODate {
  const date = toUTC(d);
  date.setUTCDate(date.getUTCDate() + n);
  return fromUTC(date);
}

export function addMonths(d: ISODate, n: number): ISODate {
  const date = toUTC(d);
  return fromUTC(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + n, 1)));
}

export const startOfMonth = (d: ISODate): ISODate => `${d.slice(0, 7)}-01`;
export const endOfMonth = (d: ISODate): ISODate => addDays(addMonths(d, 1), -1);
export const sameMonth = (a: ISODate, b: ISODate) => a.slice(0, 7) === b.slice(0, 7);

/** 0 = Sunday … 6 = Saturday. */
export const weekday = (d: ISODate) => toUTC(d).getUTCDay();

export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** First day of the week for a locale (1 = Monday, 7 = Sunday), from Intl where supported. */
export function firstDayOfWeek(locale: string): number {
  try {
    const info = (new Intl.Locale(locale) as Intl.Locale & { weekInfo?: { firstDay: number }; getWeekInfo?: () => { firstDay: number } });
    return info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay ?? 1;
  } catch {
    return 1;
  }
}

const fmt = (locale: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options });

/** "Mon 12 Mar" */
export const formatDay = (d: ISODate, locale: string) => fmt(locale, { weekday: "short", day: "numeric", month: "short" }).format(toUTC(d));
/** "12 Mar" */
export const formatShortDate = (d: ISODate, locale: string) => fmt(locale, { day: "numeric", month: "short" }).format(toUTC(d));
/** "Monday 12 March 2026" (screen-reader labels) */
export const formatLongDate = (d: ISODate, locale: string) => fmt(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(toUTC(d));
/** "March 2026" */
export const formatMonth = (d: ISODate, locale: string) => fmt(locale, { month: "long", year: "numeric" }).format(toUTC(d));
/** "March" */
export const formatMonthName = (d: ISODate, locale: string) => fmt(locale, { month: "long" }).format(toUTC(d));
/** "14 – 17 Mar" (locale-aware range) */
export const formatDateRange = (a: ISODate, b: ISODate, locale: string) => fmt(locale, { day: "numeric", month: "short" }).formatRange(toUTC(a), toUTC(b));
/** Weekday names in display order, short and long. */
export function weekdayNames(locale: string, firstDay: number): { short: string; long: string }[] {
  // 2024-01-07 was a Sunday.
  return Array.from({ length: 7 }, (_, i) => {
    const d = toUTC(addDays("2024-01-07", (firstDay + i) % 7));
    return { short: fmt(locale, { weekday: "short" }).format(d), long: fmt(locale, { weekday: "long" }).format(d) };
  });
}
/** "Mon" */
export const formatWeekdayShort = (d: ISODate, locale: string) => fmt(locale, { weekday: "short" }).format(toUTC(d));
/** "Dec" */
export const formatMonthShort = (d: ISODate, locale: string) => fmt(locale, { month: "short" }).format(toUTC(d));
/** "Mon 12 Mar 2027" */
export const formatDayYear = (d: ISODate, locale: string) => fmt(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(toUTC(d));

/** "14:32": a moment (ISO timestamp) in the visitor's own time zone. Used for hold times. */
export const formatClock = (iso: string, locale: string) => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** "Fri 12 Dec, 10:00": a product-local date + "HH:mm", minus some hours (cancellation deadlines). */
export function formatDeadline(d: ISODate, time: string, hoursBefore: number, locale: string): string {
  const [h, m] = time.split(":").map(Number);
  const date = toUTC(d);
  date.setUTCHours(h - hoursBefore, m);
  return fmt(locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}
