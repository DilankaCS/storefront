"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { JourneySteps } from "@/components/booking/JourneySteps";
import { Notice } from "@/components/Notice";
import { useT } from "@/i18n/client";
import type { BookingStepId } from "@/tenants/types";
import { OrderSummary } from "./OrderSummary";
import type { CheckoutBasket } from "./use-checkout-basket";

/** The step's h1; each step's form is labelled by it. */
export const CHECKOUT_TITLE_ID = "checkout-title";

/**
 * Frame shared by the checkout steps (docs/ux/checkout.md §4, §6, §7): journey steps, the guard states
 * (loading, empty basket, item needs attention) and, when ready, the form column with the order summary.
 * ≥1024px: form ≈ 2/3 + sticky summary ≈ 1/3. Smaller: summary bar first (collapsed), then the form.
 */
export function CheckoutLayout({
  tenant,
  steps,
  current,
  basket,
  ready,
  title,
  summaryCta,
  columns = "two",
  children,
}: {
  /** The step's page title (h1), shown above the form and the summary. */
  title: string;
  /** "two": form + order summary beside it (Your details). "one": a single narrow column (Review & pay). */
  columns?: "one" | "two";
  /** The step's main button, shown in the summary card from 1024px (the mobile bottom bar carries it below). */
  summaryCta?: ReactNode;
  tenant: string;
  steps: BookingStepId[];
  current: BookingStepId;
  basket: CheckoutBasket;
  /** False while the step's own data (saved details) is still loading. */
  ready: boolean;
  children: ReactNode;
}) {
  const t = useT();

  return (
    <div data-ah="checkout" data-ah-step={current} data-ah-variant-columns={columns} className="ah-container py-6 lg:py-10">
      <div className={columns === "one" ? "mx-auto max-w-2xl" : undefined}>
      {steps.includes(current) && (
        <div className="mb-6 lg:mb-8">
          <JourneySteps tenant={tenant} steps={steps} current={current} />
        </div>
      )}

      {basket.kind === "loading" || !ready ? (
        <CheckoutSkeleton label={t("checkout.loading")} />
      ) : basket.kind === "empty" ? (
        <div data-ah-part="empty" className="max-w-xl">
          <h1 className="text-3xl">{t("basket.empty.title")}</h1>
          <p className="mt-2 text-muted">{t("basket.empty.body")}</p>
          <Link href={`/${tenant}/products`} className="ah-btn ah-btn-primary mt-6">
            {t("basket.empty.cta")}
          </Link>
        </div>
      ) : basket.kind === "attention" ? (
        <div data-ah-part="attention" className="max-w-xl">
          <h1 className="text-3xl">{t("checkout.title")}</h1>
          <Notice tone="warning" className="mt-4">
            <p className="font-medium">{t("checkout.needsAttention")}</p>
            <p className="text-muted">{t("checkout.needsAttentionBody")}</p>
          </Notice>
          <Link href={`/${tenant}/basket`} className="ah-btn ah-btn-primary mt-6">
            {t("checkout.goToBasket")}
          </Link>
        </div>
      ) : columns === "one" ? (
        // One column (Review & pay): the step draws its own summary inside the page.
        <>
          <h1 id={CHECKOUT_TITLE_ID} className="mb-5 text-2xl">
            {title}
          </h1>
          {children}
        </>
      ) : (
        <>
        {/* Title above both columns, so the form card and the summary card start on the same line. */}
        <h1 id={CHECKOUT_TITLE_ID} className="mb-5 text-2xl">
          {title}
        </h1>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
          {/* Form first in the code, so the keyboard reaches the fields before the summary's button.
              Visually the summary sits on the right (desktop) or above the form as a bar (mobile). */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">{children}</div>
          <div className="order-first lg:sticky lg:top-20 lg:order-none lg:col-start-2 lg:row-start-1">
            <OrderSummary
              tenant={tenant}
              lines={basket.lines}
              promo={basket.promo}
              totals={basket.totals}
              holdUntil={basket.holdUntil}
              cta={summaryCta}
            />
          </div>
        </div>
        </>
      )}
      </div>
    </div>
  );
}

/**
 * A card on the checkout pages: a quiet header row (title, optional one-line note, optional action such as
 * Edit) over a thin divider, then the body, then an optional footer. Look: --ah-checkout-section-* tokens.
 */
export function CheckoutSection({
  part,
  title,
  titleId,
  note,
  action,
  footer,
  className = "",
  children,
}: {
  part: string;
  title: string;
  titleId: string;
  note?: string;
  action?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      data-ah="checkout-section"
      data-ah-part={part}
      aria-labelledby={titleId}
      className={`overflow-hidden border ${className}`}
      style={{
        background: "var(--ah-checkout-section-bg)",
        borderColor: "var(--ah-checkout-section-border)",
        borderRadius: "var(--ah-checkout-section-radius)",
        boxShadow: "var(--ah-checkout-section-shadow)",
      }}
    >
      <div data-ah-part="header" className={`flex justify-between gap-3 border-b px-4 py-3.5 sm:px-6 ${note ? "items-start" : "items-center"}`} style={{ borderColor: "var(--ah-checkout-section-border)" }}>
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg leading-snug">
            {title}
          </h2>
          {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
        </div>
        {action}
      </div>
      <div data-ah-part="body" className="px-4 py-5 sm:px-6">
        {children}
      </div>
      {footer && (
        <div data-ah-part="footer" className="border-t px-4 py-3 sm:px-6" style={{ borderColor: "var(--ah-checkout-section-border)" }}>
          {footer}
        </div>
      )}
    </section>
  );
}

/**
 * The step's main button in the summary card (desktop): submits the step's form by id, full width, with one
 * quiet line under it. Busy, not disabled, while sending, so focus stays on it.
 */
export function SummaryCta({ formId, label, note, busy = false }: { formId: string; label: ReactNode; note: string; busy?: boolean }) {
  return (
    <div className="grid gap-2">
      <button
        type="submit"
        form={formId}
        data-ah-part="cta"
        className="ah-btn ah-btn-primary w-full"
        aria-busy={busy || undefined}
        aria-disabled={busy || undefined}
      >
        {label}
      </button>
      {/* Shown inside the order summary, so it uses the summary's minor-text tokens. */}
      <p className="ah-summary-meta text-center">{note}</p>
    </div>
  );
}

/**
 * Mobile bottom bar: total + the step's CTA in the thumb zone (submits the step's form by id). Below 1024px
 * only; the page reserves room for it so it never covers focused fields. Look: --ah-checkout-bar-* tokens.
 */
export function CheckoutBar({ total, note, formId, label, busy = false }: { total: string; note: string; formId: string; label: string; busy?: boolean }) {
  return (
    <div
      data-ah="checkout-bar"
      className="fixed inset-x-0 bottom-0 z-20 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden"
      style={{ background: "var(--ah-checkout-bar-bg)", borderColor: "var(--ah-checkout-bar-border)", boxShadow: "var(--ah-checkout-bar-shadow)" }}
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <p className="min-w-0 leading-tight">
          <span className="block text-lg font-bold text-price">{total}</span>
          <span className="block text-sm text-muted">{note}</span>
        </p>
        <button type="submit" form={formId} data-ah-part="cta" className="ah-btn ah-btn-primary shrink-0" aria-busy={busy || undefined} aria-disabled={busy || undefined}>
          {label}
        </button>
      </div>
    </div>
  );
}

function CheckoutSkeleton({ label }: { label: string }) {
  const block = "rounded-control bg-surface-muted";
  return (
    <div aria-busy="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
      <p role="status" className="sr-only">
        {label}
      </p>
      <div className="grid content-start gap-4" aria-hidden="true">
        <div className={`h-9 w-48 ${block}`} />
        <div className={`h-5 w-72 max-w-full ${block}`} />
        <div className={`h-80 ${block}`} />
      </div>
      <div className={`hidden h-72 lg:block ${block}`} aria-hidden="true" />
    </div>
  );
}
