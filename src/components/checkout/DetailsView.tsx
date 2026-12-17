"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowRightIcon, ChevronDownIcon, LockIcon } from "@/components/icons";
import { Notice } from "@/components/Notice";
import type { DictKey } from "@/i18n/en";
import { useT, useTenantLocale } from "@/i18n/client";
import { countryOptions, DIAL_CODES, safeCountry, splitInternational } from "@/lib/countries";
import { formatPrice } from "@/lib/format";
import type { BookingStepId } from "@/tenants/types";
import { detailErrors, FIELD_ORDER, fieldError, useStoredDetails, writeDetails, type CheckoutDetails, type DetailField } from "./checkout-store";
import { CHECKOUT_TITLE_ID, CheckoutBar, CheckoutLayout, CheckoutSection, SummaryCta } from "./CheckoutLayout";
import { FieldError, FieldHint, FieldLabel, TextField } from "./fields";
import { useCheckoutBasket } from "./use-checkout-basket";

const FORM_ID = "checkout-details-form";

/** Step "Your details" (docs/ux/checkout.md): lead traveller only, guest checkout. */
export function DetailsView({
  tenant,
  steps,
  defaultCountry,
  needsDetails,
}: {
  tenant: string;
  steps: BookingStepId[];
  defaultCountry: string;
  /** Sent back from Review because the details were missing. */
  needsDetails: boolean;
}) {
  const t = useT();
  const basket = useCheckoutBasket(tenant);
  const stored = useStoredDetails(tenant);

  return (
    <CheckoutLayout
      title={t("checkout.details.title")}
      summaryCta={
        <SummaryCta
          formId={FORM_ID}
          label={
            <>
              {t("checkout.cta.review")}
              <ArrowRightIcon size={18} />
            </>
          }
          note={t("checkout.reviewNext")}
        />
      }
      tenant={tenant} steps={steps} current="details" basket={basket} ready={stored !== null}>
      {stored && basket.kind === "ready" && (
        <DetailsForm
          tenant={tenant}
          initial={{ ...stored, country: safeCountry(stored.country || defaultCountry) }}
          total={basket.totals.total}
          needsDetails={needsDetails}
        />
      )}
    </CheckoutLayout>
  );
}

const FIELD_ID: Record<DetailField, string> = { firstName: "ck-first-name", lastName: "ck-last-name", email: "ck-email", phone: "ck-phone" };

function DetailsForm({ tenant, initial, total, needsDetails }: { tenant: string; initial: CheckoutDetails; total: number; needsDetails: boolean }) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const router = useRouter();
  const [values, setValues] = useState(initial);
  // Errors only show after a field was left with something in it, or after "Continue".
  const [errors, setErrors] = useState<Partial<Record<DetailField, DictKey>>>({});
  const [attempt, setAttempt] = useState(0);
  const firstInvalid = useRef<DetailField | null>(null);
  const leadId = useId();
  const countries = useMemo(() => countryOptions(locale), [locale]);

  const errorCount = Object.values(errors).filter(Boolean).length;

  // After a failed "Continue": focus the first field that needs fixing. Its error is linked to it
  // (aria-describedby), so a screen reader reads it, and on a phone it scrolls into view.
  useEffect(() => {
    if (attempt > 0 && firstInvalid.current) document.getElementById(FIELD_ID[firstInvalid.current])?.focus();
  }, [attempt]);

  const update = (next: CheckoutDetails) => {
    setValues(next);
    writeDetails(tenant, next);
  };

  const change = (field: DetailField, value: string) => {
    update({ ...values, [field]: value });
    // Once a field shows an error, re-check as they type so it clears as soon as it's right.
    if (errors[field]) setErrors((e) => ({ ...e, [field]: fieldError(field, value) ?? undefined }));
  };

  const blur = (field: DetailField) => {
    let value = values[field];
    if (field === "phone") {
      // "+47 412 34 567" pasted or autofilled: take the country from it.
      const split = splitInternational(value, values.country);
      if (split) {
        value = split.number;
        update({ ...values, country: split.country, phone: split.number });
      }
    }
    if (value.trim()) setErrors((e) => ({ ...e, [field]: fieldError(field, value) ?? undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = detailErrors(values);
    if (Object.keys(found).length > 0) {
      firstInvalid.current = FIELD_ORDER.find((f) => found[f]) ?? null;
      setErrors(found);
      setAttempt((n) => n + 1);
      return;
    }
    router.push(`/${tenant}/checkout/review`);
  };

  const shown = (field: DetailField) => (errors[field] ? t(errors[field]) : null);

  return (
    <>

      {needsDetails && attempt === 0 && (
        <Notice tone="info" className="mb-4" part="needs-details">
          <p className="font-medium">{t("checkout.needsDetails")}</p>
        </Notice>
      )}

      {/* No visible error summary: four fields fit on one screen, so each field's own message is enough
          (decided 2026-12-01). Screen readers still hear the count; the trailing space makes a repeat re-read. */}
      <p role="status" className="sr-only">
        {attempt > 0 && errorCount > 0 ? t.plural("checkout.error.summary", errorCount) : ""}
        {attempt % 2 ? " " : ""}
      </p>

      <form id={FORM_ID} noValidate onSubmit={submit} aria-labelledby={CHECKOUT_TITLE_ID}>
        <CheckoutSection
          part="details-form"
          title={t("checkout.leadTraveller")}
          titleId={leadId}
          note={t("checkout.details.intro")}
          footer={
            <p data-ah-part="privacy" className="flex items-start gap-2 text-[0.8125rem] leading-snug" style={{ color: "var(--ah-form-field-hint)" }}>
              <LockIcon size={15} className="mt-px shrink-0" />
              {t("checkout.privacy")}
            </p>
          }
        >
          {/* A compact 2 × 2 grid from 640px: names, then email and phone. */}
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <TextField
                id={FIELD_ID.firstName}
                part="first-name"
                label={t("checkout.field.firstName")}
                error={shown("firstName")}
                value={values.firstName}
                onChange={(e) => change("firstName", e.target.value)}
                onBlur={() => blur("firstName")}
                autoComplete="given-name"
                autoCapitalize="words"
                spellCheck={false}
                required
              />
              <TextField
                id={FIELD_ID.lastName}
                part="last-name"
                label={t("checkout.field.lastName")}
                error={shown("lastName")}
                value={values.lastName}
                onChange={(e) => change("lastName", e.target.value)}
                onBlur={() => blur("lastName")}
                autoComplete="family-name"
                autoCapitalize="words"
                spellCheck={false}
                required
              />
            <TextField
              id={FIELD_ID.email}
              part="email"
              label={t("checkout.field.email")}
              hint={t("checkout.field.emailHint")}
              error={shown("email")}
              value={values.email}
              onChange={(e) => change("email", e.target.value)}
              onBlur={() => blur("email")}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
            />

            {/* Phone: one field in two parts (country code | number), one border and one focus ring. */}
            <div data-ah="form-field" data-ah-part="phone" data-ah-state={errors.phone ? "error" : undefined} className="grid content-start gap-1.5">
              <FieldLabel htmlFor={FIELD_ID.phone}>{t("checkout.field.phone")}</FieldLabel>
              <div className="ah-field ah-field-group">
                <div className="ah-field-overlay" data-ah-part="country-code">
                  <span aria-hidden="true" className="font-medium whitespace-nowrap">
                    <span className="text-sm" style={{ color: "var(--ah-form-field-hint)" }}>
                      {values.country}
                    </span>{" "}
                    +{DIAL_CODES[values.country]}
                  </span>
                  <ChevronDownIcon size={16} />
                  <select
                    aria-label={t("checkout.field.countryCode")}
                    autoComplete="tel-country-code"
                    value={values.country}
                    onChange={(e) => update({ ...values, country: e.target.value })}
                  >
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} (+{c.dial})
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  id={FIELD_ID.phone}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  required
                  value={values.phone}
                  onChange={(e) => change("phone", e.target.value)}
                  onBlur={() => blur("phone")}
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? `${FIELD_ID.phone}-error` : `${FIELD_ID.phone}-hint`}
                />
              </div>
              {errors.phone ? (
                <FieldError id={`${FIELD_ID.phone}-error`}>{t(errors.phone)}</FieldError>
              ) : (
                <FieldHint id={`${FIELD_ID.phone}-hint`}>{t("checkout.field.phoneHint")}</FieldHint>
              )}
            </div>
          </div>
        </CheckoutSection>

        {/* The main button lives in the summary card (desktop) or the bottom bar (mobile). The way back to the
            basket is "Edit basket" in the summary (and the Basket step), so there's no second link here. */}
      </form>

      <CheckoutBar total={formatPrice(total, locale, currency)} note={t("basket.summary.taxNote")} formId={FORM_ID} label={t("checkout.cta.reviewShort")} />
    </>
  );
}
