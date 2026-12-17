"use client";

import { useEffect, useId, useRef, useState } from "react";
import { shortWhen } from "@/components/checkout/OrderSummary";
import { XIcon } from "@/components/icons";
import { Notice } from "@/components/Notice";
import type { BookingCancellation, ManagedBooking } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatPrice } from "@/lib/format";
import { cancelBooking } from "./cancel-booking";

/**
 * Cancel booking: a confirm dialog on View booking (docs/ux/manage-booking.md). The whole booking is cancelled
 * (kept simple for now). It lists what will be cancelled, states the refund policy and the refund, and asks for an
 * explicit confirmation; "Keep my booking" is as visible as the destructive button and has focus on open.
 * Native <dialog>: focus trap, Esc closes, focus returns to the opener. Look: --ah-dialog-* tokens.
 */
export function CancelDialog({
  open,
  onClose,
  onCancelled,
  booking,
  refund,
  deadline,
  tenantName,
}: {
  open: boolean;
  onClose: () => void;
  onCancelled: (cancellation: BookingCancellation) => void;
  booking: ManagedBooking;
  refund: number;
  /** When free cancellation ends ("Fri 12 Dec, 10:00"): the rule that applies, named in the policy. */
  deadline: string;
  tenantName: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const titleId = useId();
  const price = (n: number) => formatPrice(n, locale, currency);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      keepRef.current?.focus(); // open on the safe choice
      // A history entry for the dialog, so the phone's Back button closes it instead of leaving the page (§3.4).
      window.history.pushState({ ...window.history.state, ahDialog: true }, "");
    }
    if (!open && d.open) d.close();
  }, [open]);

  // Back pressed while open: close the dialog (its history entry is already gone). While cancelling, stay open.
  const busyRef = useRef(busy);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);
  useEffect(() => {
    const onPop = () => {
      const d = ref.current;
      if (!d?.open) return;
      if (busyRef.current) window.history.pushState({ ...window.history.state, ahDialog: true }, "");
      else d.close();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /** Any close (Keep, ×, Esc, backdrop, done): drop the dialog's history entry if it's still there. */
  const handleClosed = () => {
    if (window.history.state?.ahDialog) window.history.back();
    onClose();
  };

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const result = await cancelBooking(booking.ref, refund);
    setBusy(false);
    if (result.ok) onCancelled(result.cancellation);
    else setFailed(true);
  };

  const close = () => {
    if (!busy) onClose();
  };

  return (
    <dialog
      ref={ref}
      data-ah="cancel-dialog"
      aria-labelledby={titleId}
      className="ah-dialog"
      onClose={handleClosed}
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="grid gap-5 p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-xl leading-snug">
              {t("manage.cancel.dialog.title")}
            </h2>
            <p className="mt-1 text-sm text-muted">{t("manage.cancel.dialog.intro", { ref: booking.ref })}</p>
          </div>
          <button type="button" onClick={close} aria-label={t("manage.cancel.dialog.close")} className="ah-icon-btn -mt-1 -mr-2 shrink-0" disabled={busy}>
            <XIcon size={22} />
          </button>
        </div>

        {/* What will be cancelled */}
        <ul data-ah-part="items" className="divide-y divide-line rounded-control border border-line">
          {booking.lines.map((line) => (
            <li key={line.id} className="flex items-start justify-between gap-3 px-3 py-3">
              <span className="min-w-0">
                <span className="block font-medium text-heading">{line.product.title}</span>
                <span className="ah-summary-detail block">{shortWhen(line, locale)}</span>
              </span>
              <span className="shrink-0 text-sm font-medium">{price(line.price.total)}</span>
            </li>
          ))}
        </ul>

        {/* Refund policy, always before the button */}
        <div data-ah-part="policy" className="grid gap-1.5 rounded-control px-4 py-3.5" style={{ background: "var(--ah-order-summary-panel-bg)" }}>
          <p className="text-sm font-medium text-heading">{t("manage.cancel.dialog.policyTitle")}</p>
          <ul className="ah-summary-detail grid list-disc gap-1 pl-4">
            <li>{t("manage.cancel.dialog.policy.free", { deadline })}</li>
            <li>{t("manage.payment.refundNote")}</li>
            <li>{t("manage.cancel.dialog.policy.final", { tenant: tenantName })}</li>
          </ul>
        </div>

        {/* Refund */}
        <p data-ah-part="refund" className="flex items-baseline justify-between gap-3 border-t border-line pt-4">
          <span className="font-semibold">{t("manage.cancel.dialog.total")}</span>
          <span className="text-2xl font-bold text-price">{price(refund)}</span>
        </p>

        {failed && (
          <Notice tone="danger" role="alert" part="error">
            <p className="font-medium">{t("manage.cancel.dialog.error")}</p>
          </Notice>
        )}

        {/* Actions: keep is as visible as cancel and comes first (on top on mobile, left on desktop); DOM order = visual order. */}
        <div data-ah-part="actions" className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button ref={keepRef} type="button" data-ah-part="keep" onClick={close} disabled={busy} className="ah-btn ah-btn-secondary">
            {t("manage.cancel.dialog.keep")}
          </button>
          <button type="button" data-ah-part="confirm" onClick={confirm} aria-disabled={busy} className="ah-btn ah-btn-danger">
            {busy ? t("manage.cancel.dialog.busy") : t("manage.cancel.dialog.confirm", { amount: price(refund) })}
          </button>
        </div>
      </div>
    </dialog>
  );
}
