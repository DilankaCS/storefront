"use client";

import { useId, useRef, useState } from "react";
import { checkPromoCode } from "@/app/actions/basket";
import { CheckIcon, ChevronDownIcon, TagIcon, XIcon } from "@/components/icons";
import type { AppliedPromo } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatPrice } from "@/lib/format";
import { promoDiscount } from "@/lib/pricing";
import { setPromo } from "./basket-store";

type Message = { tone: "success" | "danger"; text: string } | null;

/**
 * Promo code (feature `promoCodes`, docs/ux/basket.md §5). One code per basket: travellers can try as
 * many as they like; a valid new code replaces the current one (and says so); an invalid one never
 * removes the current one.
 */
export function PromoCode({
  tenant,
  promo,
  subtotal,
  onAnnounce,
}: {
  tenant: string;
  promo: AppliedPromo | null;
  subtotal: number;
  onAnnounce: (text: string) => void;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const saving = (p: AppliedPromo) => formatPrice(promoDiscount(subtotal, p), locale, currency);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const formId = useId();
  const inputId = useId();
  const messageId = useId();

  async function apply() {
    const value = code.trim();
    if (!value) {
      setMessage({ tone: "danger", text: t("basket.promo.empty") });
      onAnnounce(t("basket.promo.empty"));
      inputRef.current?.focus();
      return;
    }
    setPending(true);
    try {
      const result = await checkPromoCode(tenant, value);
      if (!result.ok) {
        setMessage({ tone: "danger", text: t("basket.promo.invalid") });
        onAnnounce(t("basket.promo.invalid"));
        inputRef.current?.focus();
        return;
      }
      const old = promo && promo.code !== result.promo.code ? promo.code : null;
      setPromo(tenant, result.promo);
      setCode("");
      const applied = t("basket.promo.applied", { code: result.promo.code, amount: saving(result.promo) });
      const replaced = old ? t("basket.promo.replaced", { code: result.promo.code, old }) : null;
      // Applied: the box closes and the applied row above shows the code and saving.
      setMessage(null);
      setOpen(false);
      toggleRef.current?.focus();
      onAnnounce(replaced ? `${applied} ${replaced}` : applied);
    } catch {
      setMessage({ tone: "danger", text: t("basket.promo.error") });
      onAnnounce(t("basket.promo.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    // One box: the header row reads as a place to add a code; opening grows the same box to show the field.
    // Look: --ah-promo-code-* tokens.
    <div
      data-ah="promo-code"
      data-ah-open={open || undefined}
      className="border"
      style={{
        background: open ? "var(--ah-promo-code-open-bg)" : "var(--ah-promo-code-bg)",
        borderColor: "var(--ah-promo-code-border)",
        borderStyle: open ? "solid" : "var(--ah-promo-code-border-style)",
        borderRadius: "var(--ah-promo-code-radius)",
      }}
    >
      {promo && (
        <div data-ah-part="applied" className="flex items-center gap-2 border-b border-line py-1 pr-1 pl-3 text-sm">
          <CheckIcon size={16} aria-hidden="true" className="shrink-0 text-success" />
          <p className="min-w-0 flex-1 font-medium text-success">{t("basket.promo.applied", { code: promo.code, amount: saving(promo) })}</p>
          <button
            type="button"
            className="ah-icon-btn shrink-0 pointer-fine:size-8"
            aria-label={t("basket.promo.removeLabel", { code: promo.code })}
            onClick={() => {
              setPromo(tenant, null);
              setMessage(null);
              onAnnounce(t("basket.promo.removed", { code: promo.code }));
            }}
          >
            <XIcon size={16} />
          </button>
        </div>
      )}

      <button
        type="button"
        ref={toggleRef}
        data-ah-part="toggle"
        className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-medium pointer-fine:min-h-10"
        aria-expanded={open}
        aria-controls={formId}
        onClick={() => {
          setOpen((o) => !o);
          if (!open) requestAnimationFrame(() => inputRef.current?.focus());
        }}
      >
        <TagIcon size={18} aria-hidden="true" className="shrink-0" style={{ color: "var(--ah-promo-code-icon)" }} />
        <span className="flex-1">{t(promo ? "basket.promo.change" : "basket.promo.toggle")}</span>
        <ChevronDownIcon size={16} aria-hidden="true" className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Grows from 0 to its own height (grid rows 0fr → 1fr). Reduced motion: instant (globals.css). */}
      <div className="grid transition-[grid-template-rows] duration-200 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
        <div className="min-h-0 overflow-hidden" inert={!open}>
          <form
            id={formId}
            noValidate
            className="grid gap-1 px-3 pt-1 pb-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!pending) void apply();
            }}
          >
            <label htmlFor={inputId} className="text-xs font-medium text-muted">
              {t("basket.promo.label")}
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                id={inputId}
                name="promo"
                className="ah-input min-h-11 min-w-0 flex-1 px-3 text-sm uppercase pointer-fine:min-h-9"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={code}
                aria-invalid={message?.tone === "danger" || undefined}
                aria-describedby={message ? messageId : undefined}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (message?.tone === "danger") setMessage(null);
                }}
              />
              <button type="submit" className="ah-btn ah-btn-secondary shrink-0 px-4 text-sm pointer-fine:min-h-9" aria-busy={pending || undefined} aria-disabled={pending || undefined}>
                {pending ? t("basket.promo.applying") : t("basket.promo.apply")}
              </button>
            </div>
            <p id={messageId} className={`text-sm font-medium empty:hidden ${message?.tone === "danger" ? "text-danger" : "text-success"}`}>
              {message?.text}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
