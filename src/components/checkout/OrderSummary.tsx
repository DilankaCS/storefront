"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { ChevronDownIcon, ClockIcon } from "@/components/icons";
import type { AppliedPromo, BasketLine } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import type { T } from "@/i18n/translate";
import { formatClock, formatDateRange, formatDay, formatDayYear, todayLocal } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import type { basketTotals } from "@/lib/pricing";

/** "Thu 7 Jan · 09:00", with the year only when it isn't this year. Trips: "7–12 Jan". */
export function shortWhen(line: BasketLine, locale: string): string {
  const { date, start, label, end } = line.when;
  if (end) return formatDateRange(date, end, locale);
  const day = date.slice(0, 4) === todayLocal().slice(0, 4) ? formatDay(date, locale) : formatDayYear(date, locale);
  return [day, start ?? label].filter(Boolean).join(" · ");
}

/**
 * "2 × €85", or "2 × €85 + 1 × €40" for several price groups. Lines priced per group or booking have no
 * per-person price, so they show the head count instead ("2 people").
 */
export function breakdown(line: BasketLine, price: (n: number) => string, t: T): string[] {
  const people = line.people.filter((p) => p.count > 0);
  if (people.length > 0 && people.every((p) => p.unitPrice !== null)) {
    return people.map((p) => `${p.count} × ${price(p.unitPrice!)}`);
  }
  return [t.plural("checkout.summary.people", people.reduce((n, p) => n + p.count, 0))];
}

/**
 * Read-only order summary on checkout (docs/ux/checkout.md §4, §7): compact lines, promo, total, tax note and
 * the earliest hold. ≥1024px: a card beside the form (the page makes it sticky). Smaller: starts collapsed as
 * one "Show summary · €220" row that expands in place. Look: --ah-order-summary-* tokens.
 */
export function OrderSummary({
  tenant,
  lines,
  promo,
  totals,
  holdUntil,
  cta,
}: {
  tenant: string;
  lines: BasketLine[];
  promo: AppliedPromo | null;
  totals: ReturnType<typeof basketTotals>;
  holdUntil: string;
  /** The step's main button, under the total (desktop only). */
  cta?: ReactNode;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const price = (n: number) => formatPrice(n, locale, currency);

  return (
    <section
      aria-label={t("checkout.summary.title")}
      data-ah="order-summary"
      data-ah-state={open ? "open" : "closed"}
      className="border"
      style={{
        background: "var(--ah-order-summary-bg)",
        borderColor: "var(--ah-order-summary-border)",
        borderRadius: "var(--ah-order-summary-radius)",
        boxShadow: "var(--ah-order-summary-shadow)",
      }}
    >
      {/* Mobile: the heading is the toggle. */}
      <h2 className="lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
          data-ah-part="toggle"
          className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left text-base"
        >
          <span className="flex items-center gap-1.5 font-semibold">
            {t(open ? "checkout.summary.hide" : "checkout.summary.show")}
            <ChevronDownIcon size={18} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
          <span className="font-bold text-price">{price(totals.total)}</span>
        </button>
      </h2>

      {/* Desktop: the same header row as the checkout cards (title + action over a thin divider). */}
      <div data-ah-part="header" className="hidden items-center justify-between gap-3 border-b border-line px-5 py-3.5 lg:flex">
        <h2 className="text-lg leading-snug">{t("checkout.summary.title")}</h2>
        <Link href={`/${tenant}/basket`} data-ah-part="edit-basket" className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-2 pointer-fine:min-h-8">
          {t("checkout.editBasket")}
        </Link>
      </div>

      <div id={bodyId} className={`${open ? "grid" : "hidden"} gap-4 border-t border-line px-4 pt-4 pb-5 lg:grid lg:border-t-0 lg:px-5 lg:py-5`}>

        {/* Two calm rows per line: title + total, then date + "(2 × €85)" (people and unit price in one). */}
        <ul className="grid gap-3.5" data-ah-part="lines">
          {lines.map((line) => (
            <li key={line.id} data-ah-part="line" className="grid gap-0.5 text-sm">
              <div className="flex justify-between gap-3">
                <p className="min-w-0 font-medium leading-snug text-heading">{line.product.title}</p>
                <p className="shrink-0 font-semibold">{price(line.price.total)}</p>
              </div>
              {/* Date left, breakdown right; with no room the breakdown drops under the date (right-aligned)
                  instead of squeezing it. Each "2 × €85" stays together. */}
              <div className="flex flex-wrap justify-between gap-x-3">
                <p className="ah-summary-meta self-center whitespace-nowrap">{shortWhen(line, locale)}</p>
                {/* A small label, not content: smaller text in the muted colour (lightest that keeps AA contrast). */}
                <p data-ah-part="breakdown" className="ah-summary-meta ml-auto self-center text-right">
                (
                {breakdown(line, price, t).map((part, i) => (
                  <span key={i}>
                    {i > 0 && " + "}
                    <span className="whitespace-nowrap">{part}</span>
                  </span>
                ))}
                )
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="grid gap-2 border-t border-line pt-3 text-sm">
          <dl className="grid gap-2">
            <div className="flex justify-between gap-3">
              <dt>{t.plural("basket.summary.items", totals.count)}</dt>
              <dd>{price(totals.subtotal)}</dd>
            </div>
            {promo && totals.discount > 0 && (
              <div data-ah-part="discount" className="flex justify-between gap-3 text-success">
                <dt>{t("basket.summary.discount", { code: promo.code, percent: promo.percentOff })}</dt>
                <dd>−{price(totals.discount)}</dd>
              </div>
            )}
            <div data-ah-part="total" className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <dt className="text-base font-semibold">{t("basket.summary.total")}</dt>
              <dd className="text-2xl font-bold text-price">{price(totals.total)}</dd>
            </div>
          </dl>
          {/* All-inclusive prices: never hidden (guardrail). */}
          <p className="text-right text-muted" data-ah-part="tax-note">
            {t("basket.summary.taxNote")}
          </p>
          {/* The step's main button, right under the total it confirms (desktop; the mobile bar carries it below). */}
          {cta && <div className="mt-3 hidden lg:block">{cta}</div>}
          <p className={`ah-summary-meta mt-1 flex items-center gap-1.5 ${cta ? "lg:justify-center" : ""}`} data-ah-part="hold">
            <ClockIcon size={14} aria-hidden="true" />
            {t("basket.hold.summary", { time: formatClock(holdUntil, locale) })}
          </p>
        </div>

        <Link href={`/${tenant}/basket`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-2 lg:hidden">
          {t("checkout.editBasket")}
        </Link>
      </div>
    </section>
  );
}
