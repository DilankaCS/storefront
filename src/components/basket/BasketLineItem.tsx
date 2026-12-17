"use client";

import Image from "next/image";
import Link from "next/link";
import { Notice } from "@/components/Notice";
import { HoldWarning } from "./HoldWarning";
import { CalendarIcon, CheckIcon, MapPinIcon, PencilIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { DEFAULT_BAND_ID, productTypes } from "@/data/product-types";
import type { BasketLine } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import type { T } from "@/i18n/translate";
import { formatClock, formatDateRange, formatDayYear, formatDeadline } from "@/lib/dates";
import { formatPrice, priceBasisKey } from "@/lib/format";
import type { BasketConfig } from "@/tenants/types";

/** What's happening to a line right now (not stored). */
export type LineActivity = "checking" | "checkError" | "extending" | null;

export const WARNING_MS = 5 * 60_000;

export function editHref(tenant: string, line: BasketLine): string {
  const params = new URLSearchParams({ edit: line.id, from: line.when.date, option: line.request.optionId });
  for (const [band, n] of Object.entries(line.request.counts)) if (n) params.set(`n_${band}`, String(n));
  for (const [q, a] of Object.entries(line.request.answers)) params.set(`q_${q}`, a);
  return `/${tenant}/products/${line.product.slug}?${params}`;
}

/** "Add again" after a hold ended: the product page with the same selection, as a fresh add that replaces this line. */
export function addAgainHref(tenant: string, line: BasketLine): string {
  return editHref(tenant, line).replace(/([?&])edit=/, "$1replace=");
}

export function whenText(line: BasketLine, locale: string, t: T): string {
  const { date, start, label, end, nights } = line.when;
  if (end) {
    const range = formatDateRange(date, end, locale);
    return nights ? `${range} · ${t.plural("availability.nights", nights)}` : range;
  }
  return [formatDayYear(date, locale), start ?? label].filter(Boolean).join(" · ");
}

export function peopleText(line: BasketLine, t: T): string {
  // Products without their own groups: "2 participants" / "2 travellers", from the product-type definition.
  if (line.people.length === 1 && line.people[0].bandId === DEFAULT_BAND_ID) {
    const key = productTypes[line.product.type].availability?.participants.count ?? "availability.participants.count";
    return t.plural(key, line.people[0].count);
  }
  return line.people.map((p) => t("basket.people", { label: p.label, count: p.count })).join(" · ");
}

export function cancellationText(line: BasketLine, locale: string, t: T): string {
  const c = line.cancellation;
  if (c.kind !== "free" || !c.hoursBefore) return t("detail.cancellation.nonRefundable");
  return line.when.start
    ? t("basket.cancellation.until", { deadline: formatDeadline(line.when.date, line.when.start, c.hoursBefore, locale) })
    : t.plural("detail.cancellation.free", c.hoursBefore);
}

/** One basket line (docs/ux/basket.md §4). Look: --ah-basket-item-* tokens. */
export function BasketLineItem({
  tenant,
  line,
  config,
  now,
  activity,
  highlighted,
  onRemove,
  onRetry,
  onExtend,
}: {
  tenant: string;
  line: BasketLine;
  config: BasketConfig;
  now: number;
  activity: LineActivity;
  highlighted: boolean;
  onRemove: () => void;
  onRetry: () => void;
  onExtend: () => void;
}) {
  const t = useT();
  const { locale } = useTenantLocale();
  const titleId = `basket-line-${line.id}`;
  const price = (n: number) => formatPrice(n, locale, line.price.currency);

  const holdLeft = new Date(line.holdUntil).getTime() - now;
  const blocked = line.status !== "held";
  const checking = activity === "checking";
  // The hold ran out (e.g. the traveller was away). The line stays visible but can't be booked: it's added again
  // from the product page (a fresh hold), which replaces it.
  const holdEnded = !blocked && !checking && now > 0 && holdLeft <= 0;
  // Set aside: not counted in the total, can't go to checkout as it is.
  const inactive = blocked || holdEnded;
  const warning = !inactive && !checking && activity !== "checkError" && holdLeft > 0 && holdLeft <= WARNING_MS;
  const minutesLeft = Math.max(1, Math.ceil(holdLeft / 60_000));
  const thumb = config.thumbnail;

  return (
    <li
      data-ah="basket-item"
      data-ah-state={blocked ? line.status : checking ? "checking" : holdEnded ? "hold-ended" : warning ? "hold-ending" : "held"}
      data-ah-highlight={highlighted || undefined}
      className="scroll-mt-24 border p-3 transition-colors sm:p-4"
      style={{
        background: highlighted ? "var(--ah-basket-item-highlight-bg)" : "var(--ah-basket-item-bg)",
        borderColor: highlighted ? "var(--ah-basket-item-highlight-border)" : "var(--ah-basket-item-border)",
        borderRadius: "var(--ah-basket-item-radius)",
        boxShadow: "var(--ah-basket-item-shadow)",
      }}
    >
      <article aria-labelledby={titleId} className="flex gap-3 sm:gap-4">
        {thumb !== "none" && (
          <div
            data-ah-part="image"
            className={`relative shrink-0 self-start overflow-hidden ${thumb === "wide" ? "w-24 sm:w-40" : "w-20 sm:w-28"} ${inactive ? "opacity-60 grayscale" : ""}`}
            style={{ aspectRatio: thumb === "wide" ? "var(--ah-basket-item-image-ratio)" : "1 / 1", borderRadius: "var(--ah-basket-item-image-radius)" }}
          >
            <Image src={line.product.image.src} alt="" fill sizes="(min-width: 640px) 160px, 96px" className="object-cover" unoptimized />
          </div>
        )}

        {/* Phones: one column (title, price + actions, details). From 640px: title and details on the left, and
            price with Edit / Remove right under it on the right, as one group (docs/ux/basket.md §4). */}
        <div className="grid min-w-0 flex-1 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-4">
            <div className="min-w-0 sm:col-start-1 sm:row-start-1">
              <h3 id={titleId} data-ah-part="title" className="text-lg leading-snug">
                <Link href={`/${tenant}/products/${line.product.slug}`} className="hover:underline">
                  {line.product.title}
                </Link>
              </h3>
              <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                <MapPinIcon size={14} aria-hidden="true" />
                {line.product.location}
              </p>
            </div>

            <div className="-mt-2 flex flex-col gap-1 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:items-end">
            {/* Price: never hidden (guardrail). Unavailable lines aren't counted, and say so. */}
            <div data-ah-part="price" className="sm:text-right">
              {checking ? (
                <p className="text-sm text-muted">{t("basket.checking")}</p>
              ) : (
                <>
                  <p className={`text-lg font-bold ${inactive ? "text-muted line-through" : "text-price"}`}>
                    {line.previousTotal !== undefined && !inactive && (
                      <>
                        <s className="mr-2 text-sm font-normal text-muted">
                          <span className="sr-only">{t("basket.previousPrice", { price: price(line.previousTotal) })}</span>
                          <span aria-hidden="true">{price(line.previousTotal)}</span>
                        </s>
                      </>
                    )}
                    {t("availability.total", { amount: price(line.price.total) })}
                  </p>
                  {inactive && <p className="text-sm text-muted">{t("basket.notCounted")}</p>}
                  {/* How the total is made up, right under it ("2 × €85"). */}
                  {config.slots.priceBreakdown && !inactive && <PriceDetails line={line} price={price} t={t} />}
                </>
              )}
            </div>

            {/* Remove is never harder than Add (guardrail): same size, right next to Edit. */}
            <div data-ah-part="actions" className="-ml-2 flex flex-wrap items-center gap-1 sm:-mr-2 sm:ml-0 sm:justify-end">
              {!holdEnded && (
              <Link
                href={editHref(tenant, line)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary hover:bg-surface-muted pointer-fine:min-h-8"
                aria-label={t(blocked ? "basket.chooseAnotherLabel" : "basket.editLabel", { title: line.product.title })}
              >
                <PencilIcon size={16} aria-hidden="true" />
                {blocked ? t("basket.chooseAnother") : t("basket.edit")}
              </Link>
              )}
              <button
                id={`basket-remove-${line.id}`}
                type="button"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-sm font-medium text-muted hover:bg-surface-muted hover:text-danger pointer-fine:min-h-8"
                onClick={onRemove}
                aria-label={t("basket.removeLabel", { title: line.product.title })}
              >
                <TrashIcon size={16} aria-hidden="true" />
                {t("basket.remove")}
              </button>
            </div>
            </div>

          <div className="flex min-w-0 flex-col gap-3 sm:col-start-1 sm:row-start-2">
          <dl className="grid gap-1.5 text-sm">
            <div className="flex items-start gap-2">
              <dt className="sr-only">{t("basket.when")}</dt>
              <CalendarIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
              <dd data-ah-part="when">{whenText(line, locale, t)}</dd>
            </div>
            <div className="flex items-start gap-2">
              <dt className="sr-only">{t("basket.who")}</dt>
              <UsersIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
              <dd data-ah-part="people">{peopleText(line, t)}</dd>
            </div>
          </dl>

          {config.slots.answers && line.answers.length > 0 && (
            <dl data-ah-part="answers" className="grid gap-1.5 text-sm">
              {line.answers.map((a) => (
                <div key={a.questionId}>
                  <dt className="text-muted">{a.question}</dt>
                  <dd>{a.answer}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* Cancellation terms: never hidden (guardrail, policy before payment). */}
          <p data-ah-part="cancellation" className="flex items-start gap-2 text-sm">
            {line.cancellation.kind === "free" && <CheckIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-success" />}
            {/* Same treatment as the product page key facts: free cancellation in the success colour. */}
            <span className={`font-medium ${line.cancellation.kind === "free" ? "text-success" : ""}`}>{cancellationText(line, locale, t)}</span>
          </p>


          {/* Status: hold time, warning, re-check result. Only one at a time. */}
          <div data-ah-part="status">
            {blocked ? (
              <Notice tone="danger">
                <p className="font-medium">{line.status === "datePassed" ? t("basket.datePassed") : t("basket.unavailable")}</p>
              </Notice>
            ) : holdEnded ? (
              <HoldWarning
                part="hold-ended"
                text={t("basket.hold.ended", { time: formatClock(line.holdUntil, locale) })}
                detail={t("basket.hold.endedDetail")}
                actionLabel={t("basket.hold.addAgain")}
                ariaLabel={t("basket.hold.addAgainLabel", { title: line.product.title })}
                href={addAgainHref(tenant, line)}
              />
            ) : activity === "checkError" ? (
              <Notice tone="danger">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{t("basket.checkError")}</span>
                  <button type="button" className="ah-btn ah-btn-ghost min-h-11 px-0 text-sm" onClick={onRetry}>
                    {t("basket.retry")}
                  </button>
                </p>
              </Notice>
            ) : line.previousTotal !== undefined && !checking && !warning ? (
              <Notice tone="info">
                <p>{t("basket.priceChanged")}</p>
                <p className="text-muted">{t("basket.hold.item", { time: formatClock(line.holdUntil, locale) })}</p>
              </Notice>
            ) : warning ? (
              <HoldWarning
                text={t.plural("basket.hold.warningItem", minutesLeft)}
                actionLabel={t("basket.hold.extend")}
                busyLabel={t("basket.hold.extending")}
                busy={activity === "extending"}
                onAction={onExtend}
              />
            ) : !checking ? (
              <p className="text-sm text-muted">{t("basket.hold.item", { time: formatClock(line.holdUntil, locale) })}</p>
            ) : null}
          </div>
          </div>

        </div>
      </article>
    </li>
  );
}

/** How the line total is made up: one row per group ("Adults: 2 × €210"), or "2 × €85" for a single group. */
function PriceDetails({ line, price, t }: { line: BasketLine; price: (n: number) => string; t: T }) {
  const rows =
    line.price.basis === "person"
      ? line.people.map((p) => {
          const amount = p.unitPrice ? price(p.unitPrice) : t("basket.free");
          return {
            key: p.bandId,
            text:
              p.bandId === DEFAULT_BAND_ID
                ? t("basket.priceLineSingle", { count: p.count, price: amount })
                : t("basket.priceLine", { label: p.label, count: p.count, price: amount }),
          };
        })
      : [{ key: "flat", text: t("basket.priceFlat", { price: price(line.price.unit), basis: t(priceBasisKey[line.price.basis]) }) }];
  return (
    <ul data-ah-part="price-details" aria-label={t("basket.priceDetails")} className="mt-0.5 grid gap-0.5 text-sm text-muted">
      {rows.map((r) => (
        <li key={r.key}>{r.text}</li>
      ))}
    </ul>
  );
}
