"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { JourneySteps } from "@/components/booking/JourneySteps";
import { CheckIcon } from "@/components/icons";
import { useT, useTenantLocale } from "@/i18n/client";
import { DIAL_CODES } from "@/lib/countries";
import { formatDay } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import type { BasketThumbnail, BookingStepId } from "@/tenants/types";
import { useConfirmedBooking, type ConfirmedBooking } from "./booking-store";
import { CheckoutSection } from "./CheckoutLayout";
import { CancellationSummary, SummaryLine } from "./ReviewView";

/**
 * Booking confirmation (docs/ux/confirmation.md), one calm column:
 * 1. A personal hero: success mark, "You're booked, Ingrid!", where the email went, the reference with Copy.
 * 2. What happens next: inbox, on the day, changing the booking (with the cancellation policy in short).
 * 3. Your booking: every item with its own cancellation, the lead traveller, the total.
 * 4. Actions: Manage booking (main), Explore more activities, Print.
 * Opened later or on another device (no snapshot here): the reference, a pointer to the email, the actions.
 */
export function ConfirmationView({
  tenant,
  brand,
  reference,
  steps,
  thumbnail,
}: {
  tenant: string;
  brand: string;
  reference: string;
  steps: BookingStepId[];
  thumbnail: BasketThumbnail;
}) {
  const booking = useConfirmedBooking(tenant, reference);

  return (
    <div data-ah="confirmation" className="ah-container py-6 lg:py-10">
      <div className="mx-auto max-w-2xl">
        {steps.includes("confirmation") && (
          <div className="mb-8 print:hidden">
            <JourneySteps tenant={tenant} steps={steps} current="confirmation" />
          </div>
        )}
        {booking === undefined ? (
          <div aria-busy="true" className="grid justify-items-center gap-4 py-10" aria-hidden="true">
            <div className="size-16 rounded-full bg-surface-muted" />
            <div className="h-8 w-64 rounded-control bg-surface-muted" />
            <div className="h-5 w-80 max-w-full rounded-control bg-surface-muted" />
          </div>
        ) : (
          <Confirmed tenant={tenant} brand={brand} reference={reference} booking={booking} showImages={thumbnail !== "none"} />
        )}
      </div>
    </div>
  );
}

function Confirmed({ tenant, brand, reference, booking, showImages }: { tenant: string; brand: string; reference: string; booking: ConfirmedBooking | null; showImages: boolean }) {
  const t = useT();
  const customer = booking?.customer;
  return (
    <BookingDocument
      brand={brand}
      reference={reference}
      booking={booking}
      focusHeading
      showImages={showImages}
      title={customer?.firstName ? t("confirmation.title", { name: customer.firstName }) : t("confirmation.titleNoName")}
      sub={customer?.email ? t("confirmation.sent", { email: customer.email }) : t("confirmation.sentNoEmail")}
      changeStep={
        booking && (
          <>
            {t("confirmation.next.change.body")}
            <div className="mt-1.5">
              <CancellationSummary lines={booking.lines} t={t} />
            </div>
          </>
        )
      }
      totalsNote={<p className="ah-summary-detail mt-2 text-right">{t("confirmation.noPayment")}</p>}
      actions={
        <>
          <Link href={`/${tenant}/manage`} className="ah-btn ah-btn-primary">
            {t("confirmation.manage")}
          </Link>
          <Link href={`/${tenant}/products`} className="ah-btn ah-btn-secondary">
            {t("confirmation.explore")}
          </Link>
          <button type="button" onClick={() => window.print()} className="ah-btn ah-btn-ghost">
            {t("confirmation.print")}
          </button>
        </>
      }
    />
  );
}

type Line = ConfirmedBooking["lines"][number];

/**
 * The booking document, shared by the confirmation page and Manage booking's View booking, so a traveller always
 * sees their booking the same way: voucher → (notice) → What happens next → Your booking → actions.
 * Manage booking adds a status badge, each item's current status, refunds and its own actions.
 */
export function BookingDocument({
  brand,
  reference,
  booking,
  title,
  sub,
  focusHeading = false,
  badge,
  facts,
  notice,
  changeStep,
  inboxBody,
  lineStatus,
  showImages = false,
  totalLabel,
  totalsNote,
  actions,
}: {
  brand: string;
  reference: string;
  booking: ConfirmedBooking | null;
  title: string;
  sub: string;
  /** Arriving as the result of an action (Confirm): move focus to the heading so screen readers announce it. */
  focusHeading?: boolean;
  badge?: ReactNode;
  facts?: { label: string; value: string }[];
  /** Shown under the voucher (e.g. "This booking was cancelled"). */
  notice?: ReactNode;
  /** Body of "Need to change something?"; without it, What happens next is hidden (finished bookings). */
  changeStep?: ReactNode;
  /** Step 1 text; defaults to the just-booked wording ("on their way…"). */
  inboxBody?: string;
  lineStatus?: (line: Line) => { status: { tone: "success" | "warning" | "muted"; text: string }; inactive: boolean };
  showImages?: boolean;
  totalLabel?: string;
  /** Under the total (refunds, demo note). */
  totalsNote?: ReactNode;
  actions: ReactNode;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextId = useId();
  const bookingId = useId();
  const price = (n: number) => formatPrice(n, locale, currency);

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
  }, [focusHeading]);

  return (
    <div className="grid gap-6">
      {/* 1. The voucher: the booking + reference, like a ticket with a tear-off stub. */}
      <Voucher brand={brand} reference={reference} booking={booking} badge={badge} facts={facts}>
        <h1 ref={headingRef} tabIndex={-1} className="text-3xl outline-none">
          {title}
        </h1>
        <p className="mt-2 text-muted [overflow-wrap:anywhere]">{sub}</p>
      </Voucher>

      {notice}

      {booking ? (
        <>
          {/* 2. What happens next */}
          {changeStep && (
            <CheckoutSection part="next" title={t("confirmation.next.title")} titleId={nextId}>
              <ol className="grid gap-4">
                <NextStep n={1} title={t("confirmation.next.inbox.title")}>
                  {inboxBody ?? t("confirmation.next.inbox.body", { email: booking.customer.email })}
                </NextStep>
                <NextStep n={2} title={t("confirmation.next.day.title")}>
                  {t("confirmation.next.day.body", { phone: `+${DIAL_CODES[booking.customer.country] ?? ""} ${booking.customer.phone}` })}
                </NextStep>
                <NextStep n={3} title={t("confirmation.next.change.title")}>
                  {changeStep}
                </NextStep>
              </ol>
            </CheckoutSection>
          )}

          {/* 3. Your booking */}
          <section
            aria-labelledby={bookingId}
            data-ah="order-summary"
            data-ah-part="confirmed-booking"
            className="overflow-hidden border"
            style={{
              background: "var(--ah-order-summary-bg)",
              borderColor: "var(--ah-order-summary-border)",
              borderRadius: "var(--ah-order-summary-radius)",
              boxShadow: "var(--ah-order-summary-shadow)",
            }}
          >
            <div data-ah-part="header" className="border-b border-line px-4 py-3.5 sm:px-6">
              <h2 id={bookingId} className="text-lg leading-snug">
                {t("confirmation.booking")}
              </h2>
            </div>
            <div className="grid gap-5 px-4 py-5 sm:px-6">
              <ul className="divide-y divide-line" data-ah-part="lines">
                {booking.lines.map((line) => {
                  const s = lineStatus?.(line);
                  return <SummaryLine key={line.id} line={line} price={price} t={t} locale={locale} showImage={showImages} status={s?.status} inactive={s?.inactive} />;
                })}
              </ul>

              <div data-ah-part="lead-traveller" className="grid gap-0.5 rounded-control px-4 py-3.5 [overflow-wrap:anywhere]" style={{ background: "var(--ah-order-summary-panel-bg)" }}>
                <p className="ah-summary-detail">{t("checkout.leadTraveller")}</p>
                <p className="text-base font-medium text-heading">
                  {booking.customer.firstName} {booking.customer.lastName}
                </p>
                <p className="ah-summary-detail">{booking.customer.email}</p>
                <p className="ah-summary-detail">
                  +{DIAL_CODES[booking.customer.country] ?? ""} {booking.customer.phone}
                </p>
              </div>

              <div className="border-t border-line pt-4">
                {booking.promo && booking.totals.discount > 0 && (
                  <p data-ah-part="discount" className="mb-1 flex justify-between gap-3 text-sm text-success">
                    <span>{t("basket.summary.discount", { code: booking.promo.code, percent: booking.promo.percentOff })}</span>
                    <span>−{price(booking.totals.discount)}</span>
                  </p>
                )}
                <div data-ah-part="total" className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-semibold">{totalLabel ?? t("basket.summary.total")}</span>
                  <span className="text-2xl font-bold text-price">{price(booking.totals.total)}</span>
                </div>
                <p className="text-right text-sm text-muted">{t("basket.summary.taxNote")}</p>
                {totalsNote}
              </div>
            </div>
          </section>
        </>
      ) : (
        <p className="text-center text-muted">{t("confirmation.fallback.body")}</p>
      )}

      {/* 4. Actions */}
      <div data-ah-part="actions" className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center print:hidden">
        {actions}
      </div>
    </div>
  );
}

/**
 * The voucher: a ticket-like card. Top (tinted): "Booking confirmed" badge, the brand, the heading and where the
 * email went. A dashed tear line with half-circle notches. Stub: the booking reference (large, with Copy) and the
 * key facts. Look: --ah-confirmation-* tokens.
 */
export function Voucher({
  brand,
  reference,
  booking,
  badge,
  facts: factsOverride,
  children,
}: {
  brand: string;
  reference: string;
  booking: ConfirmedBooking | null;
  /** Replaces the "Booking confirmed" badge (e.g. a status badge on Manage booking). */
  badge?: ReactNode;
  /** Replaces the key facts in the stub. */
  facts?: { label: string; value: string }[];
  children: ReactNode;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const [copied, setCopied] = useState(false);
  const radius = "var(--ah-confirmation-voucher-radius)";
  const facts = factsOverride ?? (booking
    ? [
        { label: t("checkout.leadTraveller"), value: `${booking.customer.firstName} ${booking.customer.lastName}` },
        { label: t("confirmation.bookedOnLabel"), value: formatDay(booking.createdAt.slice(0, 10), locale) },
        { label: t("confirmation.items"), value: String(booking.lines.length) },
        { label: t("basket.summary.total"), value: formatPrice(booking.totals.total, locale, currency) },
      ]
    : []);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
    } catch {
      // Clipboard blocked: the reference is plain text and can still be selected.
    }
  };

  return (
    <section
      data-ah-part="voucher"
      className="relative border"
      style={{
        background: "var(--ah-confirmation-voucher-bg)",
        borderColor: "var(--ah-confirmation-voucher-border)",
        borderRadius: radius,
        boxShadow: "var(--ah-confirmation-voucher-shadow)",
      }}
    >
      {/* Top */}
      <div data-ah-part="voucher-top" className="px-5 pt-5 pb-7 sm:px-8 sm:pt-6" style={{ background: "var(--ah-confirmation-voucher-top-bg)", borderRadius: `${radius} ${radius} 0 0` }}>
        <div className="mb-4 flex items-center justify-between gap-3">
          {badge ?? (
            <span
              data-ah-part="badge"
              className="inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 text-sm font-medium"
              style={{ background: "var(--ah-confirmation-icon-bg)", color: "var(--ah-color-text)" }}
            >
              <span aria-hidden="true" className="grid size-5 place-items-center rounded-full" style={{ color: "var(--ah-confirmation-icon)" }}>
                <CheckIcon size={16} strokeWidth={2.5} />
              </span>
              {t("confirmation.badge")}
            </span>
          )}
          <span data-ah-part="brand" className="truncate text-sm font-semibold tracking-wide text-heading">
            {brand}
          </span>
        </div>
        {children}
      </div>

      {/* Tear line: dashes and two half-circle notches cut into the edges (decorative). */}
      <div aria-hidden="true" data-ah-part="tear" className="relative">
        <div className="mx-5 border-t-2 border-dashed sm:mx-8" style={{ borderColor: "var(--ah-confirmation-tear)" }} />
        <span
          className="absolute top-1/2 left-0 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full border"
          style={{ background: "var(--ah-confirmation-notch-bg)", borderColor: "var(--ah-confirmation-voucher-border)", clipPath: "inset(0 0 0 50%)" }}
        />
        <span
          className="absolute top-1/2 right-0 size-8 translate-x-1/2 -translate-y-1/2 rounded-full border"
          style={{ background: "var(--ah-confirmation-notch-bg)", borderColor: "var(--ah-confirmation-voucher-border)", clipPath: "inset(0 50% 0 0)" }}
        />
      </div>

      {/* Stub */}
      <div data-ah-part="stub" className="px-5 pt-6 pb-6 sm:px-8">
        <p className="ah-summary-detail tracking-widest uppercase">{t("confirmation.ref")}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <p data-ah-part="reference" className="text-3xl font-semibold tracking-[0.12em] text-heading select-all">
            {reference}
          </p>
          <button type="button" onClick={copy} aria-label={t("confirmation.copyLabel")} className="ah-btn ah-btn-secondary min-w-24 px-4 text-sm print:hidden">
            {copied ? (
              <>
                <CheckIcon size={16} />
                {t("confirmation.copied")}
              </>
            ) : (
              t("confirmation.copy")
            )}
          </button>
          <span role="status" className="sr-only">
            {copied ? t("confirmation.copiedSr") : ""}
          </span>
        </div>

        {facts.length > 0 && (
          <dl data-ah-part="facts" className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="min-w-0">
                <dt className="ah-summary-detail">{f.label}</dt>
                <dd className="truncate font-medium text-heading">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

function NextStep({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3.5">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-sm font-semibold text-heading">
        {n}
      </span>
      <div className="min-w-0 pt-0.5">
        <p className="font-medium text-heading">{title}</p>
        <div className="ah-summary-detail mt-0.5 [overflow-wrap:anywhere]">{children}</div>
      </div>
    </li>
  );
}
