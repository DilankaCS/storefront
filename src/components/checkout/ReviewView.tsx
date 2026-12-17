"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { cancellationText } from "@/components/basket/BasketLineItem";
import { writeBasket } from "@/components/basket/basket-store";
import { AlertIcon, CheckIcon, ChevronDownIcon, ClockIcon, PencilIcon, XIcon } from "@/components/icons";
import { Notice } from "@/components/Notice";
import type { BasketLine } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import type { T } from "@/i18n/translate";
import { AH_BOOKING_TERMS_URL } from "@/lib/adventurehub";
import { DIAL_CODES } from "@/lib/countries";
import { formatClock } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import type { BasketThumbnail, BookingStepId } from "@/tenants/types";
import { detailsComplete, useStoredDetails, writeDetails, type CheckoutDetails } from "./checkout-store";
import { CHECKOUT_TITLE_ID, CheckoutLayout, CheckoutSection, SummaryCta } from "./CheckoutLayout";
import { saveConfirmedBooking } from "./booking-store";
import { confirmBooking } from "./confirm-booking";
import { FieldError } from "./fields";
import { breakdown, shortWhen } from "./OrderSummary";
import { useCheckoutBasket, type CheckoutBasket } from "./use-checkout-basket";

const FORM_ID = "checkout-review-form";

type Phase = "idle" | "confirming" | "error" | "done";
type Ready = Extract<CheckoutBasket, { kind: "ready" }>;

/**
 * Step "Review & pay" (docs/ux/checkout.md), one narrow column (decided 2026-12-01):
 * 1. "Your booking": an expandable summary. Closed it still shows the total and the cancellation policy in
 *    short form (guardrail: both visible before payment); open it lists every item with its deadline, and the
 *    lead traveller's details.
 * 2. "Payment": payment placeholder, terms (required) and marketing (optional), then Confirm with the amount.
 */
export function ReviewView({
  tenant,
  tenantName,
  steps,
  marketingConsent,
  thumbnail,
}: {
  tenant: string;
  tenantName: string;
  steps: BookingStepId[];
  marketingConsent: boolean;
  /** Product photos on the items follow the basket setting ("none" hides them). */
  thumbnail: BasketThumbnail;
}) {
  const t = useT();
  const router = useRouter();
  const basket = useCheckoutBasket(tenant);
  const stored = useStoredDetails(tenant);
  const [phase, setPhase] = useState<Phase>("idle");
  const missingDetails = stored !== null && !detailsComplete(stored) && phase !== "done";

  // No valid details (new tab, or they were cleared): back to "Your details", which says why.
  useEffect(() => {
    if (missingDetails && basket.kind === "ready") router.replace(`/${tenant}/checkout?needs=details`);
  }, [missingDetails, basket.kind, router, tenant]);

  // Booked: the basket is emptied, so don't fall into the "empty basket" state on the way out.
  if (phase === "done") {
    return (
      <div className="ah-container py-16">
        <p role="status" className="text-lg font-medium">
          {t("checkout.confirmed")}
        </p>
      </div>
    );
  }

  return (
    <CheckoutLayout
      title={t("checkout.review.title")}
      columns="one"
      tenant={tenant}
      steps={steps}
      current="review"
      basket={basket}
      ready={stored !== null && !missingDetails}
    >
      {stored && basket.kind === "ready" && (
        <ReviewForm
          tenant={tenant}
          tenantName={tenantName}
          basket={basket}
          details={stored}
          marketingConsent={marketingConsent}
          thumbnail={thumbnail}
          phase={phase}
          setPhase={setPhase}
        />
      )}
    </CheckoutLayout>
  );
}

function ReviewForm({
  tenant,
  tenantName,
  basket,
  details,
  marketingConsent,
  thumbnail,
  phase,
  setPhase,
}: {
  tenant: string;
  tenantName: string;
  basket: Ready;
  details: CheckoutDetails;
  marketingConsent: boolean;
  thumbnail: BasketThumbnail;
  phase: Phase;
  setPhase: (p: Phase) => void;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const router = useRouter();
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const busy = useRef(false);
  const termsRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const paymentId = useId();
  const confirming = phase === "confirming";
  const total = formatPrice(basket.totals.total, locale, currency);

  useEffect(() => {
    if (phase === "error") errorRef.current?.focus();
  }, [phase]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current) return; // no double submit
    if (!terms) {
      setTermsError(true);
      termsRef.current?.focus();
      return;
    }
    busy.current = true;
    setPhase("confirming");
    try {
      const result = await confirmBooking({ lines: basket.lines, promo: basket.promo, customer: details, marketingConsent: marketingConsent && marketing });
      if (!result.ok) throw new Error("not confirmed");
      setPhase("done");
      // Keep what was booked for the confirmation page, then empty the basket and the saved details.
      saveConfirmedBooking(tenant, { ref: result.ref, createdAt: new Date().toISOString(), lines: basket.lines, promo: basket.promo, totals: basket.totals, customer: details });
      writeBasket(tenant, () => ({ lines: [], promo: null }));
      writeDetails(tenant, null);
      router.replace(`/${tenant}/booking/${result.ref}`);
    } catch {
      busy.current = false;
      setPhase("error"); // everything they entered is kept
    }
  };

  const [termsBefore, termsAfter = ""] = t("checkout.terms").split("{terms}");

  return (
    <form id={FORM_ID} noValidate onSubmit={submit} aria-labelledby={CHECKOUT_TITLE_ID} aria-busy={confirming || undefined} className="grid gap-5">
      {/* 1. Your booking (expandable) */}
      <BookingSummary tenant={tenant} basket={basket} details={details} thumbnail={thumbnail} />

      {/* 2. Payment: placeholder, terms and marketing (separate, both unticked), then Confirm. */}
      <CheckoutSection part="review-payment" title={t("checkout.review.payment")} titleId={paymentId}>
        <p data-ah-part="payment-placeholder" className="rounded-control border border-dashed border-line-strong bg-surface-muted p-4 text-sm text-muted">
          {t("checkout.payment.placeholder")}
        </p>

        <fieldset disabled={confirming} data-ah-part="consent" className="mt-4 grid gap-1">
          <div data-ah="form-field" data-ah-part="terms" data-ah-state={termsError ? "error" : undefined} className="grid gap-1">
            <label className="flex min-h-11 cursor-pointer items-start gap-2.5 py-1 text-sm pointer-fine:min-h-0">
              <input
                ref={termsRef}
                type="checkbox"
                className="ah-check mt-px size-4"
                checked={terms}
                onChange={(e) => {
                  setTerms(e.target.checked);
                  if (e.target.checked) setTermsError(false);
                }}
                aria-invalid={termsError || undefined}
                aria-describedby={termsError ? "ck-terms-error" : undefined}
                required
              />
              <span>
                {termsBefore}
                <a href={AH_BOOKING_TERMS_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">
                  {t("checkout.terms.link")}
                  <span className="sr-only"> {t("checkout.terms.newTab")}</span>
                </a>
                {termsAfter}
              </span>
            </label>
            {termsError && <FieldError id="ck-terms-error">{t("checkout.terms.error")}</FieldError>}
          </div>

          {marketingConsent && (
            <div data-ah="form-field" data-ah-part="marketing">
              <label className="flex min-h-11 cursor-pointer items-start gap-2.5 py-1 text-sm pointer-fine:min-h-0">
                <input type="checkbox" className="ah-check mt-px size-4" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} aria-describedby="ck-marketing-hint" />
                <span>
                  {t("checkout.marketing", { tenant: tenantName })}
                  <span id="ck-marketing-hint" className="block text-xs" style={{ color: "var(--ah-form-field-hint)" }}>
                    {t("checkout.marketing.hint")}
                  </span>
                </span>
              </label>
            </div>
          )}
        </fieldset>

        {phase === "error" && (
          <div ref={errorRef} tabIndex={-1} className="mt-4 outline-none" data-ah-part="submit-error">
            <Notice tone="danger" role="alert">
              <p className="font-medium">{t("checkout.error.submit")}</p>
            </Notice>
          </div>
        )}

        {/* Confirm: states the amount; busy, not disabled, while sending (focus stays on it). */}
        <div className="mt-5 grid gap-2">
          <SummaryCta formId={FORM_ID} busy={confirming} label={confirming ? t("checkout.confirming") : t("checkout.cta.confirm", { total })} note={t("checkout.noCharge")} />
          <p className="ah-summary-meta flex items-center justify-center gap-1.5" data-ah-part="hold">
            <ClockIcon size={14} aria-hidden="true" />
            {t("basket.hold.summary", { time: formatClock(basket.holdUntil, locale) })}
          </p>
        </div>
        <p role="status" className="sr-only">
          {confirming ? t("checkout.confirming") : ""}
        </p>
      </CheckoutSection>
    </form>
  );
}

/**
 * "Your booking": an expandable summary card (look: --ah-order-summary-* tokens, as the summary on Your details).
 * Closed: item count, total, tax note and the cancellation policy in short form (never hidden: guardrail).
 * Open: each item (date, "(2 × €85)", price, its own cancellation deadline), promo, the lead traveller with Edit.
 */
function BookingSummary({ tenant, basket, details, thumbnail }: { tenant: string; basket: Ready; details: CheckoutDetails; thumbnail: BasketThumbnail }) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const titleId = useId();
  const price = (n: number) => formatPrice(n, locale, currency);
  const { lines, promo, totals } = basket;

  return (
    <section
      aria-labelledby={titleId}
      data-ah="order-summary"
      data-ah-part="review-summary"
      data-ah-state={open ? "open" : "closed"}
      className="overflow-hidden border"
      style={{
        background: "var(--ah-order-summary-bg)",
        borderColor: "var(--ah-order-summary-border)",
        borderRadius: "var(--ah-order-summary-radius)",
        boxShadow: "var(--ah-order-summary-shadow)",
      }}
    >
      <div data-ah-part="header" className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
        <h2 id={titleId} className="text-lg leading-snug">
          {t("checkout.review.booking")}
          <span className="ml-2 text-sm font-normal text-muted">{t.plural("basket.summary.items", lines.length)}</span>
        </h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
          data-ah-part="toggle"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline pointer-fine:min-h-8"
        >
          {t(open ? "checkout.review.hideDetails" : "checkout.review.showDetails")}
          <ChevronDownIcon size={16} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      <div className="grid gap-5 px-4 py-5 sm:px-6">
        {/* Details: only while open. A calm receipt: roomy items, a soft panel for the traveller. */}
        <div id={bodyId} hidden={!open} className="grid gap-5">
          {/* No "Edit basket" here: at the payment step the basket is fixed (decided 2026-12-01). */}
          <ul className="divide-y divide-line border-b border-line pb-1" data-ah-part="lines">
            {lines.map((line) => (
              <SummaryLine key={line.id} line={line} price={price} t={t} locale={locale} showImage={thumbnail !== "none"} />
            ))}
          </ul>

          <div data-ah-part="lead-traveller" className="flex items-start justify-between gap-4 rounded-control px-4 py-3.5" style={{ background: "var(--ah-order-summary-panel-bg)" }}>
            <div className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
              <p className="ah-summary-detail">{t("checkout.leadTraveller")}</p>
              <p className="text-base font-medium text-heading">
                {details.firstName} {details.lastName}
              </p>
              <p className="ah-summary-detail">{details.email}</p>
              <p className="ah-summary-detail">
                +{DIAL_CODES[details.country] ?? ""} {details.phone}
              </p>
            </div>
            <QuietLink href={`/${tenant}/checkout`} part="edit-details" label={t("checkout.edit")} ariaLabel={t("checkout.editDetails")} />
          </div>

          {/* Subtotal and promo only when a code applies (otherwise the subtotal just repeats the total). */}
          {promo && totals.discount > 0 && (
            <dl className="grid gap-1 text-sm">
              <div className="flex justify-between gap-3">
                <dt>{t.plural("basket.summary.items", totals.count)}</dt>
                <dd>{price(totals.subtotal)}</dd>
              </div>
              <div data-ah-part="discount" className="flex justify-between gap-3 text-success">
                <dt>{t("basket.summary.discount", { code: promo.code, percent: promo.percentOff })}</dt>
                <dd>−{price(totals.discount)}</dd>
              </div>
            </dl>
          )}
        </div>

        {/* Always visible: total and tax note. The short cancellation line shows while closed; once open,
            each item shows its own policy, so it would only repeat (the guardrail holds either way). */}
        <div className={open ? "border-t border-line pt-4" : undefined}>
          <div data-ah-part="total" className="flex items-baseline justify-between gap-3">
            <span className="text-base font-semibold">{t("basket.summary.total")}</span>
            <span className="text-2xl font-bold text-price">{price(totals.total)}</span>
          </div>
          <p className="text-right text-sm text-muted" data-ah-part="tax-note">
            {t("basket.summary.taxNote")}
          </p>
        </div>
        {!open && <CancellationSummary lines={lines} t={t} />}
      </div>
    </section>
  );
}

/**
 * One item, open view, as a roomy block: title + date on the left, price + "(2 × €85)" on the right, then its
 * cancellation on its own line with a small tick (free) or warning (non-refundable).
 */
export function SummaryLine({
  line,
  price,
  t,
  locale,
  showImage = false,
  status,
  inactive = false,
}: {
  line: BasketLine;
  price: (n: number) => string;
  t: T;
  locale: string;
  /** A small product photo on the left (Review & pay, Manage booking). */
  showImage?: boolean;
  /** Replaces the booking-time policy line with the item's current status (Manage booking). */
  status?: { tone: "success" | "warning" | "muted"; text: string };
  /** Cancelled or past: dimmed, price struck through. */
  inactive?: boolean;
}) {
  const c = line.cancellation;
  const free = c.kind === "free" && !!c.hoursBefore;
  const policy = free ? cancellationText(line, locale, t) : t("detail.cancellation.nonRefundable");
  const tone = status?.tone ?? (free ? "success" : "warning");
  const text = status?.text ?? `${policy}${c.text ? ` · ${c.text}` : ""}`;

  return (
    <li data-ah-part="line" data-ah-state={inactive ? "inactive" : undefined} className="flex gap-3 py-4 first:pt-0 sm:gap-4">
      {showImage && (
        <div
          data-ah-part="image"
          className={`relative size-14 shrink-0 overflow-hidden sm:size-[4.5rem] ${inactive ? "opacity-60 grayscale" : ""}`}
          style={{ borderRadius: "var(--ah-order-summary-image-radius)" }}
        >
          <Image src={line.product.image.src} alt="" fill sizes="72px" className="object-cover" unoptimized />
        </div>
      )}
      <div className="min-w-0 flex-1">
      {/* Row 1: title + price. Row 2: date + "(2 × €85)"; with no room the breakdown drops under the date. */}
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-base font-medium leading-snug text-heading">{line.product.title}</p>
        <p className={`shrink-0 text-base font-semibold ${inactive ? "text-muted line-through" : ""}`}>{price(line.price.total)}</p>
      </div>
      <div className="mt-1 flex flex-wrap justify-between gap-x-3 gap-y-0.5">
        <p className="ah-summary-detail whitespace-nowrap">{shortWhen(line, locale)}</p>
        <p data-ah-part="breakdown" className="ah-summary-detail ml-auto text-right">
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
      {line.answers.length > 0 && <p className="ah-summary-detail mt-1">{line.answers.map((a) => `${a.question}: ${a.answer}`).join(" · ")}</p>}
      <p data-ah-part="cancellation" data-ah-tone={tone} className="ah-summary-detail mt-2.5 flex items-start gap-1.5">
        <span aria-hidden="true" className={`mt-px shrink-0 ${tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : ""}`}>
          {tone === "success" ? <CheckIcon size={14} /> : tone === "warning" ? <AlertIcon size={14} /> : <XIcon size={14} />}
        </span>
        <span>{text}</span>
      </p>
      </div>
    </li>
  );
}

/** A quiet text link with a pencil (Edit basket, Edit details): no underline until hovered. */
function QuietLink({ href, part, label, ariaLabel }: { href: string; part: string; label: string; ariaLabel?: string }) {
  return (
    <Link
      href={href}
      data-ah-part={part}
      aria-label={ariaLabel}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-medium text-primary hover:underline pointer-fine:min-h-8"
    >
      <PencilIcon size={14} />
      {label}
    </Link>
  );
}

/**
 * The cancellation policy in short form, always visible (guardrail). All free → "Free cancellation up to
 * 24 hours before" (or "on all items" when the hours differ). Any non-refundable item is called out.
 */
export function CancellationSummary({ lines, t }: { lines: BasketLine[]; t: T }) {
  const free = lines.filter((l) => l.cancellation.kind === "free" && l.cancellation.hoursBefore);
  const nonRefundable = lines.length - free.length;
  const hours = new Set(free.map((l) => l.cancellation.hoursBefore));

  const text =
    nonRefundable === 0
      ? hours.size === 1
        ? t.plural("detail.cancellation.free", [...hours][0]!)
        : t("checkout.review.freeAll")
      : nonRefundable === lines.length
        ? t("checkout.review.nonRefundable")
        : t.plural("checkout.review.someNonRefundable", nonRefundable);

  return (
    <p data-ah-part="cancellation-summary" data-ah-tone={nonRefundable ? "warning" : "success"} className="flex items-start gap-2 text-sm">
      <span aria-hidden="true" className={`mt-0.5 shrink-0 ${nonRefundable ? "text-warning" : "text-success"}`}>
        {nonRefundable ? <AlertIcon size={16} /> : <CheckIcon size={16} />}
      </span>
      <span>{text}</span>
    </p>
  );
}
