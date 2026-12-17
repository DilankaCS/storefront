"use client";

import Link from "next/link";
import { useId, type Ref } from "react";
import type { AppliedPromo } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatPrice } from "@/lib/format";
import type { basketTotals } from "@/lib/pricing";
import type { BasketConfig } from "@/tenants/types";
import { PromoCode } from "./PromoCode";

/** Whether checkout can start, and if not, why (the reason is always shown, never a silent disabled button). */
export type CheckoutState = { kind: "ready" } | { kind: "blocked"; count: number } | { kind: "nothingHeld" } | { kind: "checking" } | { kind: "checkFailed" };

type Totals = ReturnType<typeof basketTotals>;

function useCheckoutReason(state: CheckoutState): string | null {
  const t = useT();
  if (state.kind === "blocked") return t.plural("basket.cta.blocked", state.count);
  if (state.kind === "nothingHeld") return t("basket.cta.nothingHeld");
  if (state.kind === "checking") return t("basket.cta.checking");
  if (state.kind === "checkFailed") return t("basket.cta.checkFailed");
  return null;
}

/** The checkout button: a link when ready, otherwise a described, aria-disabled button. */
function CheckoutButton({
  state,
  href,
  label,
  reasonId,
  onBlocked,
  className = "",
  buttonRef,
}: {
  state: CheckoutState;
  href: string;
  label: string;
  reasonId?: string;
  onBlocked: () => void;
  className?: string;
  buttonRef?: Ref<HTMLAnchorElement & HTMLButtonElement>;
}) {
  if (state.kind === "ready") {
    return (
      <Link ref={buttonRef} href={href} data-ah-part="cta" className={`ah-btn ah-btn-primary ${className}`}>
        {label}
      </Link>
    );
  }
  return (
    <button
      ref={buttonRef}
      type="button"
      data-ah-part="cta"
      className={`ah-btn ah-btn-primary ${className}`}
      aria-disabled="true"
      aria-busy={state.kind === "checking" || undefined}
      aria-describedby={reasonId}
      style={{ opacity: 0.55, cursor: "not-allowed" }}
      onClick={onBlocked}
    >
      {label}
    </button>
  );
}

/** Summary card (docs/ux/basket.md §4). Look: --ah-basket-summary-* tokens. */
export function BasketSummary({
  tenant,
  config,
  promoCodes,
  promo,
  totals,
  updating,
  checkout,
  checkoutHref,
  onBlocked,
  onAnnounce,
  ctaRef,
}: {
  tenant: string;
  config: BasketConfig;
  promoCodes: boolean;
  promo: AppliedPromo | null;
  totals: Totals;
  updating: boolean;
  checkout: CheckoutState;
  checkoutHref: string;
  onBlocked: () => void;
  onAnnounce: (text: string) => void;
  ctaRef?: Ref<HTMLAnchorElement & HTMLButtonElement>;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const price = (n: number) => formatPrice(n, locale, currency);
  const reason = useCheckoutReason(checkout);
  const reasonId = useId();
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      data-ah="basket-summary"
      className="grid gap-4 border p-5"
      style={{
        background: "var(--ah-basket-summary-bg)",
        borderColor: "var(--ah-basket-summary-border)",
        borderRadius: "var(--ah-basket-summary-radius)",
        boxShadow: "var(--ah-basket-summary-shadow)",
      }}
    >
      <h2 id={titleId} className="text-xl">
        {t("basket.summary.title")}
      </h2>

      <dl className="grid gap-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt>{t.plural("basket.summary.items", totals.count)}</dt>
          <dd>{updating ? t("basket.summary.updating") : price(totals.subtotal)}</dd>
        </div>
        {promo && totals.discount > 0 && (
          <div data-ah-part="discount" className="flex justify-between gap-3 text-success">
            <dt>{t("basket.summary.discount", { code: promo.code, percent: promo.percentOff })}</dt>
            <dd>−{price(totals.discount)}</dd>
          </div>
        )}
      </dl>

      {/* Below the divider: promo code (if on), then the total it changes. */}
      <div className="grid gap-4 border-t border-line pt-3">
        {promoCodes && <PromoCode tenant={tenant} promo={promo} subtotal={totals.subtotal} onAnnounce={onAnnounce} />}
        <div>
          <dl>
            <div data-ah-part="total" className="flex items-baseline justify-between gap-3">
              <dt className="text-base font-semibold">{t("basket.summary.total")}</dt>
              <dd className="text-2xl font-bold text-price">{updating ? t("basket.summary.updating") : price(totals.total)}</dd>
            </div>
          </dl>
          {/* All-inclusive prices: never hidden (guardrail). */}
          <p className="text-right text-sm text-muted" data-ah-part="tax-note">
            {t("basket.summary.taxNote")}
          </p>
        </div>
      </div>

      <div className="grid gap-2">
        <CheckoutButton
          state={checkout}
          href={checkoutHref}
          label={t("basket.cta.checkout")}
          reasonId={reason ? reasonId : undefined}
          onBlocked={onBlocked}
          className="w-full"
          buttonRef={ctaRef}
        />
        {reason && (
          <p id={reasonId} className={`text-sm font-medium ${checkout.kind === "checking" ? "text-muted" : "text-danger"}`}>
            {reason}
          </p>
        )}
        {/* {config.slots.trustNote && <p className="text-center text-sm text-muted">{t("basket.summary.noPayment")}</p>} */}
      </div>
    </section>
  );
}

/** Mobile bottom bar: total + Checkout in the thumb zone. Look: --ah-basket-bar-* tokens. */
export function BasketBar({
  totals,
  updating,
  checkout,
  checkoutHref,
  onBlocked,
  hidden,
}: {
  totals: Totals;
  updating: boolean;
  checkout: CheckoutState;
  checkoutHref: string;
  onBlocked: () => void;
  hidden: boolean;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const reason = useCheckoutReason(checkout);
  const reasonId = useId();

  return (
    <div
      data-ah="basket-bar"
      // Hidden while the summary's own button is on screen: never two checkout buttons at once.
      inert={hidden}
      aria-hidden={hidden || undefined}
      className={`fixed inset-x-0 bottom-0 z-20 border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-transform lg:hidden ${hidden ? "translate-y-full" : ""}`}
      style={{ background: "var(--ah-basket-bar-bg)", borderColor: "var(--ah-basket-bar-border)", boxShadow: "var(--ah-basket-bar-shadow)" }}
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <p className="min-w-0 leading-tight">
          <span className="block text-lg font-bold text-price">{updating ? t("basket.summary.updating") : formatPrice(totals.total, locale, currency)}</span>
          <span id={reason ? reasonId : undefined} className={`block text-sm ${reason && checkout.kind !== "checking" ? "font-medium text-danger" : "text-muted"}`}>
            {reason ?? t("basket.summary.taxNote")}
          </span>
        </p>
        <CheckoutButton state={checkout} href={checkoutHref} label={t("basket.cta.checkoutShort")} reasonId={reason ? reasonId : undefined} onBlocked={onBlocked} className="shrink-0" />
      </div>
    </div>
  );
}
