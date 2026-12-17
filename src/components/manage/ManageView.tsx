"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BookingDocument } from "@/components/checkout/ConfirmationView";
import { ArrowLeftIcon, CheckIcon } from "@/components/icons";
import { Notice } from "@/components/Notice";
import type { BookingCancellation, ManagedBooking } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatDay } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import type { BasketThumbnail } from "@/tenants/types";
import { bookingState, deadlineText, type BookingStatus } from "./booking-status";
import { CancelDialog } from "./CancelDialog";
import { ContactLinks } from "./ContactLinks";

type Contact = { email?: string; phone?: string };

/**
 * View booking (/manage/[ref]): the same booking document as the confirmation page (BookingDocument), so the
 * traveller sees their booking exactly as they did after confirming. Manage booking adds: a status badge, each
 * status of finished bookings, the refund, and Cancel booking (a confirm dialog with the refund policy;
 * `?cancel=1` opens it). Statuses are kept simple: Confirmed, Cancelled, Completed.
 */
export function ManageView({
  tenant,
  brand,
  tenantName,
  booking,
  contact,
  selfService,
  thumbnail,
}: {
  tenant: string;
  brand: string;
  tenantName: string;
  booking: ManagedBooking;
  contact: Contact;
  selfService: boolean;
  thumbnail: BasketThumbnail;
}) {
  const t = useT();
  const now = useNow();

  return (
    <div data-ah="manage-booking" className="ah-container py-6 lg:py-10">
      <div className="mx-auto max-w-2xl">
        <Link href={`/${tenant}/manage`} data-ah-part="back" className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline print:hidden pointer-fine:min-h-8">
          <ArrowLeftIcon size={16} />
          {t("manage.back")}
        </Link>
        {now > 0 ? (
          <BookingView tenant={tenant} brand={brand} tenantName={tenantName} booking={booking} contact={contact} selfService={selfService} thumbnail={thumbnail} now={now} />
        ) : (
          <div aria-busy="true" className="grid gap-4" aria-hidden="true">
            <div className="h-64 rounded-card bg-surface-muted" />
            <div className="h-48 rounded-card bg-surface-muted" />
          </div>
        )}
      </div>
    </div>
  );
}

/** The visitor's clock, which decides what's still cancellable. 0 until mounted (the server doesn't know the time). */
export function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return now;
}

function BookingView({
  tenant,
  brand,
  tenantName,
  booking: initial,
  contact,
  selfService,
  thumbnail,
  now,
}: {
  tenant: string;
  brand: string;
  tenantName: string;
  booking: ManagedBooking;
  contact: Contact;
  selfService: boolean;
  thumbnail: BasketThumbnail;
  now: number;
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const price = (n: number) => formatPrice(n, locale, currency);
  const params = useSearchParams();
  // A cancellation made on this page (UI only: the mock keeps nothing, so a refresh shows the booking as before).
  const [cancelledHere, setCancelledHere] = useState<BookingCancellation | null>(null);
  const [dialogOpen, setDialogOpen] = useState(() => params.get("cancel") === "1");
  const doneRef = useRef<HTMLDivElement>(null);
  const booking: ManagedBooking = { ...initial, cancellation: initial.cancellation ?? cancelledHere };
  const { status, canCancel, refund, reason, deadlineLine } = bookingState(booking, now);
  const deadline = deadlineLine ? deadlineText(deadlineLine, locale) : "";
  const cancellation = booking.cancellation;
  const name = booking.customer.firstName;

  // Same heading as the confirmation while the booking is confirmed; otherwise say what happened.
  const title = status === "confirmed" ? t("confirmation.title", { name }) : t("manage.view.greeting", { name });
  const sub =
    status === "confirmed"
      ? t("confirmation.sent", { email: booking.customer.email })
      : t.plural("manage.view.sub", booking.lines.length, { date: formatDay(booking.createdAt.slice(0, 10), locale) });

  const closeDialog = () => setDialogOpen(false);

  // Opened from My bookings with ?cancel=1: drop it straight away so refresh doesn't reopen the dialog.
  // A layout effect, so it runs before the dialog adds its own history entry.
  useLayoutEffect(() => {
    if (new URLSearchParams(window.location.search).has("cancel")) window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);

  useEffect(() => {
    if (cancelledHere) doneRef.current?.focus();
  }, [cancelledHere]);

  const showCancel = canCancel && selfService;

  let notice: ReactNode = null;
  if (cancelledHere) {
    notice = (
      <div ref={doneRef} tabIndex={-1} className="outline-none">
        <Notice tone="success" role="status" part="cancel-done">
          <div>
            <p className="font-medium">{t("manage.cancel.done", { amount: price(cancelledHere.refund) })}</p>
            <p className="ah-summary-detail mt-0.5">
              {t("manage.cancel.emailed", { email: booking.customer.email })} {t("manage.cancel.doneRef", { ref: cancelledHere.ref })}
            </p>
          </div>
        </Notice>
      </div>
    );
  } else if (cancellation) {
    notice = (
      <Notice tone="info" part="status-notice">
        <p className="font-medium">{t("manage.cancelledNotice", { date: formatDay(cancellation.cancelledAt.slice(0, 10), locale), amount: price(cancellation.refund) })}</p>
      </Notice>
    );
  } else if (status === "completed") {
    notice = (
      <Notice tone="success" part="status-notice">
        <p className="font-medium">{t("manage.completedNotice")}</p>
      </Notice>
    );
  } else if (!canCancel) {
    // Say why it can't be cancelled online, and who can help.
    notice = (
      <Notice tone="warning" part="status-notice">
        <p className="font-medium">{reason === "ended" ? t("manage.none.ended", { tenant: tenantName, deadline }) : t("manage.none.nonRefundable", { tenant: tenantName })}</p>
        <ContactLinks contact={contact} />
      </Notice>
    );
  } else if (!selfService) {
    // Free to cancel, but this tenant handles cancellations itself: say how (cancelling must never be hard to find).
    notice = (
      <Notice tone="info" part="status-notice">
        <p className="font-medium">{t("manage.contactToCancel", { tenant: tenantName, deadline })}</p>
        <ContactLinks contact={contact} />
      </Notice>
    );
  } else {
    // Free to cancel online: name the deadline and offer Cancel near the top (the main button sits lower, with the actions).
    notice = (
      <p data-ah-part="cancel-hint" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm print:hidden">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="text-success">
            <CheckIcon size={14} />
          </span>
          {t("manage.freeUntil", { deadline })}
        </span>
        <button type="button" onClick={() => setDialogOpen(true)} className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2 pointer-fine:min-h-8">
          {t("manage.cancel.cta")}
        </button>
      </p>
    );
  }

  return (
    <>
      <BookingDocument
        brand={brand}
        reference={booking.ref}
        booking={booking}
        title={title}
        sub={sub}
        // Confirmed = the confirmation's own "Booking confirmed" badge; other states show their status.
        badge={status === "confirmed" ? undefined : <StatusBadge status={status} />}
        notice={notice}
        showImages={thumbnail !== "none"}
        // Confirmed items keep their booking-time cancellation line; cancelled / completed items say so.
        lineStatus={
          status === "confirmed"
            ? undefined
            : () => ({ status: { tone: "muted", text: t(status === "cancelled" ? "manage.line.cancelled" : "manage.line.past") }, inactive: status === "cancelled" })
        }
        changeStep={
          status === "confirmed" && (
            <>
              {t("manage.change.body", { tenant: tenantName })}
              <ContactLinks contact={contact} className="mt-1" />
            </>
          )
        }
        inboxBody={t("manage.next.inbox.body", { email: booking.customer.email })}
        totalLabel={t("manage.payment.paid")}
        totalsNote={
          cancellation && cancellation.refund > 0 && (
            <>
              <p data-ah-part="refunded" className="mt-2 flex justify-between gap-3 text-sm text-success">
                <span>{t("manage.payment.refunded")}</span>
                <span>−{price(cancellation.refund)}</span>
              </p>
              <p className="ah-summary-detail text-right">{t("manage.payment.refundNote")}</p>
            </>
          )
        }
        actions={
          <>
            {showCancel && (
              <button type="button" onClick={() => setDialogOpen(true)} data-ah-part="cancel-cta" className="ah-btn ah-btn-secondary">
                {t("manage.cancel.cta")}
              </button>
            )}
            <Link href={`/${tenant}/products`} className="ah-btn ah-btn-secondary">
              {t("confirmation.explore")}
            </Link>
            <button type="button" onClick={() => window.print()} className="ah-btn ah-btn-ghost">
              {t("confirmation.print")}
            </button>
          </>
        }
      />
      {showCancel && (
        <CancelDialog
          open={dialogOpen}
          onClose={closeDialog}
          onCancelled={(c) => {
            setCancelledHere(c);
            closeDialog();
            const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
          }}
          booking={booking}
          refund={refund}
          deadline={deadline}
          tenantName={tenantName}
        />
      )}
    </>
  );
}

/** Booking status badge. Look: --ah-manage-status-* tokens (tint + dot; text stays in the body colour). */
export function StatusBadge({ status }: { status: BookingStatus }) {
  const t = useT();
  return (
    <span
      data-ah-part="status"
      data-ah-state={status}
      className="inline-flex items-center gap-2 rounded-full py-1 pr-3 pl-2.5 text-sm font-medium"
      style={{ background: `var(--ah-manage-status-${status}-bg)`, color: "var(--ah-color-text)" }}
    >
      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: `var(--ah-manage-status-${status}-dot)` }} />
      {t(`manage.status.${status}`)}
    </span>
  );
}
