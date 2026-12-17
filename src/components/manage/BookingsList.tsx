"use client";

import Image from "next/image";
import Link from "next/link";
import { useId } from "react";
import { CheckIcon } from "@/components/icons";
import type { ManagedBooking } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatDay } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import type { BasketThumbnail } from "@/tenants/types";
import { bookingState, deadlineText, lineStart } from "./booking-status";
import { StatusBadge, useNow } from "./ManageView";

/**
 * My bookings (/manage): every booking of the traveller, as cards with their status and actions.
 * Upcoming (soonest first) above Past and cancelled (most recent first). UI only: the list comes from the
 * booking service (mock); who the traveller is = sign-in, out of scope (KNOWN_GAPS).
 */
export function BookingsList({
  tenant,
  tenantName,
  bookings,
  selfService,
  thumbnail,
}: {
  tenant: string;
  tenantName: string;
  bookings: ManagedBooking[];
  selfService: boolean;
  thumbnail: BasketThumbnail;
}) {
  const t = useT();
  const now = useNow();
  const ids = { upcoming: useId(), past: useId() };
  const name = bookings[0]?.customer.firstName;

  const rows = bookings.map((booking) => {
    const summary = bookingState(booking, now);
    const sorted = [...booking.lines].sort((a, b) => lineStart(a).getTime() - lineStart(b).getTime());
    return { booking, summary, first: sorted[0], last: sorted[sorted.length - 1], start: lineStart(sorted[0]).getTime() };
  });
  const upcoming = rows.filter((r) => r.summary.status === "confirmed").sort((a, b) => a.start - b.start);
  const past = rows.filter((r) => r.summary.status !== "confirmed").sort((a, b) => b.start - a.start);

  return (
    <div data-ah="manage-bookings" className="ah-container py-6 lg:py-10">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl">{t("manage.list.title")}</h1>
        {name && <p className="mt-2 text-muted">{t("manage.list.intro", { name, tenant: tenantName })}</p>}

        {now === 0 ? (
          <div aria-busy="true" aria-hidden="true" className="mt-8 grid gap-4">
            <div className="h-40 rounded-card bg-surface-muted" />
            <div className="h-40 rounded-card bg-surface-muted" />
          </div>
        ) : bookings.length === 0 ? (
          <div data-ah-part="empty" className="mt-8 rounded-card border border-line px-6 py-10 text-center">
            <p className="text-lg font-medium text-heading">{t("manage.list.empty.title")}</p>
            <p className="mt-1 text-muted">{t("manage.list.empty.body")}</p>
            <Link href={`/${tenant}/products`} className="ah-btn ah-btn-primary mt-5">
              {t("manage.explore")}
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-10">
            <section aria-labelledby={ids.upcoming} data-ah-part="upcoming">
              <h2 id={ids.upcoming} className="text-lg">
                {t("manage.list.upcoming")} <span className="font-normal text-muted">({upcoming.length})</span>
              </h2>
              {upcoming.length === 0 ? (
                <p className="mt-3 text-muted">
                  {t("manage.list.noUpcoming")}{" "}
                  <Link href={`/${tenant}/products`} className="font-medium text-primary hover:underline">
                    {t("manage.explore")}
                  </Link>
                </p>
              ) : (
                <ul className="mt-4 grid gap-4">
                  {upcoming.map((r) => (
                    <BookingCard key={r.booking.ref} tenant={tenant} tenantName={tenantName} {...r} selfService={selfService} thumbnail={thumbnail} />
                  ))}
                </ul>
              )}
            </section>

            {past.length > 0 && (
              <section aria-labelledby={ids.past} data-ah-part="past">
                <h2 id={ids.past} className="text-lg">
                  {t("manage.list.past")} <span className="font-normal text-muted">({past.length})</span>
                </h2>
                <ul className="mt-4 grid gap-4">
                  {past.map((r) => (
                    <BookingCard key={r.booking.ref} tenant={tenant} tenantName={tenantName} {...r} selfService={selfService} thumbnail={thumbnail} />
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type Line = ManagedBooking["lines"][number];

function BookingCard({
  tenant,
  tenantName,
  booking,
  summary,
  first,
  last,
  selfService,
  thumbnail,
}: {
  tenant: string;
  tenantName: string;
  booking: ManagedBooking;
  summary: ReturnType<typeof bookingState>;
  first: Line;
  last: Line;
  selfService: boolean;
  thumbnail: BasketThumbnail;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const titleId = useId();
  const { status, canCancel } = summary;
  const open = status === "confirmed";
  const dimmed = !open;
  const more = booking.lines.length - 1;
  const dates = first.when.date === last.when.date ? formatDay(first.when.date, locale) : `${formatDay(first.when.date, locale)} – ${formatDay(last.when.date, locale)}`;
  const href = `/${tenant}/manage/${booking.ref}`;
  // The earliest free-cancellation deadline applies. Without self-service, say who to contact (never hide how to cancel).
  const deadline = summary.deadlineLine ? deadlineText(summary.deadlineLine, locale) : "";
  const freeUntil = !canCancel ? null : selfService ? t("manage.freeUntil", { deadline }) : t("manage.contactToCancel", { tenant: tenantName, deadline });

  return (
    <li
      data-ah="booking-card"
      data-ah-state={status}
      aria-labelledby={titleId}
      className="overflow-hidden border"
      style={{
        background: "var(--ah-order-summary-bg)",
        borderColor: "var(--ah-order-summary-border)",
        borderRadius: "var(--ah-order-summary-radius)",
        boxShadow: "var(--ah-order-summary-shadow)",
      }}
    >
      <div className="flex gap-4 p-4 sm:p-5">
        {thumbnail !== "none" && (
          <div
            data-ah-part="image"
            className={`relative size-20 shrink-0 overflow-hidden sm:size-24 ${dimmed ? "opacity-70 grayscale" : ""}`}
            style={{ borderRadius: "var(--ah-order-summary-image-radius)" }}
          >
            <Image src={first.product.image.src} alt="" fill sizes="96px" className="object-cover" unoptimized />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <StatusBadge status={status} />
            <p data-ah-part="total" className={`text-base font-semibold ${status === "cancelled" ? "text-muted line-through" : ""}`}>
              {formatPrice(booking.totals.total, locale, currency)}
            </p>
          </div>
          <h3 id={titleId} className="mt-2 text-base font-medium leading-snug text-heading">
            {first.product.title}
            {more > 0 && <span className="font-normal text-muted"> {t("manage.list.more", { count: more })}</span>}
          </h3>
          <p data-ah-part="dates" className="ah-summary-detail mt-1">
            {dates}
          </p>
          <p data-ah-part="ref" className="ah-summary-meta mt-0.5">
            {booking.ref} · {t.plural("manage.list.items", booking.lines.length)}
          </p>
          {freeUntil && (
            <p data-ah-part="cancellation" className="ah-summary-detail mt-2 flex items-start gap-1.5">
              <span aria-hidden="true" className="mt-px shrink-0 text-success">
                <CheckIcon size={14} />
              </span>
              <span>{freeUntil}</span>
            </p>
          )}
        </div>
      </div>

      {/* Actions: View is the main one; Cancel stays quiet; finished bookings offer Book again. */}
      <div data-ah-part="actions" className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3 sm:px-5">
        {canCancel && selfService && (
          <Link href={`${href}?cancel=1`} data-ah-part="cancel" className="ah-btn ah-btn-ghost" aria-describedby={titleId}>
            {t("manage.cancel.cta")}
          </Link>
        )}
        {!open && (
          <Link href={`/${tenant}/products/${first.product.slug}`} data-ah-part="book-again" className="ah-btn ah-btn-ghost" aria-describedby={titleId}>
            {t("manage.list.bookAgain")}
          </Link>
        )}
        <Link href={href} data-ah-part="view" className="ah-btn ah-btn-secondary" aria-describedby={titleId}>
          {t("manage.list.view")}
        </Link>
      </div>
    </li>
  );
}
