import type { PriceBasis } from "@/data/types";
import type { DictKey } from "@/i18n/en";
import type { T } from "@/i18n/translate";

export function formatPrice(amount: number, locale: string, currency: string): string {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(amount);
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatDuration(minutes: number, t: T): string {
  if (minutes >= 1440) return t.plural("duration.days", Math.round(minutes / 1440));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return t("duration.hoursMinutes", { h, m });
  if (h) return t("duration.hours", { h });
  return t("duration.minutes", { m });
}

export const priceBasisKey: Record<PriceBasis, DictKey> = {
  person: "price.perPerson",
  group: "price.perGroup",
  unit: "price.perBooking",
};

/** Compact basis labels ("/person") for tight spaces; pair with the full label for screen readers. */
export const priceBasisShortKey: Record<PriceBasis, DictKey> = {
  person: "price.perPersonShort",
  group: "price.perGroupShort",
  unit: "price.perBookingShort",
};
