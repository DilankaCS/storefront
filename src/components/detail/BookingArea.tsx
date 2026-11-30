"use client";

import { useId, useRef, type ReactNode } from "react";
import { AvailabilityProvider, type AvailabilityProduct } from "@/components/booking/AvailabilityProvider";
import { AvailabilityResults } from "@/components/booking/AvailabilityResults";
import { BookingFooter } from "@/components/booking/BookingFooter";
import { ParticipantsField } from "@/components/booking/ParticipantsField";
import { WhenField, type PanelMode, type WhenFieldHandle } from "@/components/booking/WhenField";
import { CheckIcon, XIcon } from "@/components/icons";
import type { AvailabilityDefinition } from "@/data/product-types";
import { useT } from "@/i18n/client";
import type { AvailabilityConfig, BookingPlacement } from "@/tenants/types";

/** ?from=&guests= from the URL (INFORMATION_ARCHITECTURE §5). Unknown or bad values are ignored. */
export type BookingPrefill = { from?: string; to?: string; guests?: string };

export type BookingSummary = {
  product: AvailabilityProduct;
  /** Pre-formatted price parts (formatted on the server with the tenant locale). */
  price: { isFrom: boolean; amount: string; basis: string };
  cancellation: { free: boolean; summary: string };
  limited: boolean;
  bookable: boolean;
  /** Availability step for this product type; missing = not bookable online yet. */
  availability?: AvailabilityDefinition;
  availabilityConfig: AvailabilityConfig;
  /** Anchor of the related products block (for "See similar" when sold out), if it renders. */
  relatedId?: string;
  prefill: BookingPrefill;
};

/**
 * The booking area, always in the most reachable place (UX spec product-detail §3, §7; availability spec):
 * - ≥1024px: booking card in the right column (sticky by default; it never grows past the viewport,
 *   the results scroll inside it and the total + Continue stay visible)
 * - <1024px: sticky bottom bar (price + CTA in the thumb zone) opening a bottom sheet with the same widget
 * Both share one AvailabilityProvider, so the selection is the same in either view.
 * Look: --ah-booking-card-* and --ah-booking-bar-* tokens.
 */
export function BookingArea({ summary, placement }: { summary: BookingSummary; placement: BookingPlacement }) {
  const content = (
    <>
      <BookingCard summary={summary} placement={placement} />
      <BookingBar summary={summary} />
    </>
  );
  if (!summary.bookable || !summary.availability) return content;
  return (
    <AvailabilityProvider def={summary.availability} config={summary.availabilityConfig} product={summary.product} prefill={summary.prefill}>
      {content}
    </AvailabilityProvider>
  );
}

function Price({ price }: { price: BookingSummary["price"] }) {
  const t = useT();
  return (
    <p data-ah-part="price" className="leading-tight">
      {price.isFrom && <span className="block text-sm text-muted">{t("detail.priceFrom")}</span>}
      <span className={`font-bold text-price text-xl`}>{price.amount}</span>{" "}
      <span className="text-sm text-muted">{price.basis}</span>
    </p>
  );
}

function Cancellation({ cancellation }: { cancellation: BookingSummary["cancellation"] }) {
  return (
    <p data-ah-part="cancellation" className={`flex items-start gap-1.5 text-sm font-medium ${cancellation.free ? "text-success" : "text-fg"}`}>
      {cancellation.free && <CheckIcon size={18} className="mt-px shrink-0" />}
      {cancellation.summary}
    </p>
  );
}

function SoldOut({ relatedId }: { relatedId?: string }) {
  const t = useT();
  return (
    <div data-ah-part="sold-out" className="flex flex-col gap-3">
      <p className="font-semibold text-heading">{t("detail.soldOut")}</p>
      <p className="text-sm text-muted">{t("detail.soldOutBody")}</p>
      {relatedId && (
        <a href={`#${relatedId}`} className="ah-btn ah-btn-secondary w-full">
          {t("detail.seeSimilar")}
        </a>
      )}
    </div>
  );
}

function NotOnline() {
  const t = useT();
  return <p className="rounded-control bg-surface-muted p-4 text-sm text-muted">{t("availability.notOnline")}</p>;
}

/** Fields + scrolling results + pinned footer. */
function Widget({ mode, months, scrollClass, footerClass }: { mode: PanelMode; months: number; scrollClass: string; footerClass?: string }) {
  const results = useRef<HTMLDivElement>(null);
  const when = useRef<WhenFieldHandle>(null);
  return (
    <>
      <div className="flex shrink-0 flex-col gap-4">
        <WhenField ref={when} mode={mode} months={months} />
        <ParticipantsField />
      </div>
      <div className={scrollClass}>
        <AvailabilityResults ref={results} onMoreDates={() => when.current?.open()} />
      </div>
      {footerClass !== undefined && (
        <div className={footerClass}>
          <BookingFooter
            onNeedsSelection={() => {
              results.current?.scrollIntoView({ block: "nearest" });
              results.current?.focus({ preventScroll: true });
            }}
          />
        </div>
      )}
    </>
  );
}

function BookingBody({ summary, children }: { summary: BookingSummary; children: ReactNode }) {
  if (!summary.bookable) return <SoldOut relatedId={summary.relatedId} />;
  if (!summary.availability) return <NotOnline />;
  return children;
}

function BookingCard({ summary, placement }: { summary: BookingSummary; placement: BookingPlacement }) {
  const t = useT();
  const sticky = placement === "sticky-sidebar";

  return (
    <aside
      data-ah="booking-card"
      data-ah-variant={placement}
      aria-label={t("detail.booking.title")}
      className={`hidden lg:z-[25] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:self-start ${sticky ? "lg:sticky lg:top-[var(--ah-detail-sticky-top)]" : ""}`}
    >
      {/* The whole card scrolls inside itself when the screen is short; the total + Continue stay pinned
          to its bottom edge. The date panel is a top-layer dialog, so this scroll box never clips it. */}
      <div
        className="flex flex-col gap-4 overflow-y-auto overflow-x-hidden overscroll-contain border p-6 pb-0"
        style={{
          background: "var(--ah-booking-card-bg)",
          borderColor: "var(--ah-booking-card-border)",
          boxShadow: "var(--ah-booking-card-shadow)",
          borderRadius: "var(--ah-booking-card-radius)",
          maxHeight: sticky ? "calc(100dvh - var(--ah-detail-sticky-top) - 1.5rem)" : undefined,
        }}
      >
        <div className="flex shrink-0 flex-col gap-1.5">
          <Cancellation cancellation={summary.cancellation} />
          {summary.limited && summary.bookable && <p className="text-sm font-medium text-warning">{t("detail.limited")}</p>}
        </div>
        <BookingBody summary={summary}>
          <Widget
            mode="popover"
            months={summary.availabilityConfig.monthsDesktop}
            scrollClass="min-w-0"
            footerClass="sticky bottom-0 z-10 -mx-6 mt-auto shrink-0 border-t border-line bg-[var(--ah-booking-card-bg)] px-6 pt-4 pb-6"
          />
        </BookingBody>
      </div>
    </aside>
  );
}

function BookingBar({ summary }: { summary: BookingSummary }) {
  const t = useT();
  const sheetRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <div
      data-ah="booking-bar"
      className="fixed inset-x-0 bottom-0 z-30 border-t lg:hidden"
      style={{
        background: "var(--ah-booking-bar-bg)",
        borderColor: "var(--ah-booking-bar-border)",
        boxShadow: "var(--ah-booking-bar-shadow)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="ah-container flex min-h-20 items-center justify-between gap-4 py-3">
        <div className="min-w-0">
          <Price price={summary.price} />
          {!summary.bookable && <p className="text-sm text-muted">{t("detail.soldOut")}</p>}
        </div>
        {summary.bookable ? (
          <button type="button" data-ah-part="cta" className="ah-btn ah-btn-primary shrink-0" aria-haspopup="dialog" onClick={() => sheetRef.current?.showModal()}>
            {t("detail.cta.checkAvailability")}
          </button>
        ) : (
          summary.relatedId && (
            <a href={`#${summary.relatedId}`} className="ah-btn ah-btn-secondary shrink-0">
              {t("detail.seeSimilar")}
            </a>
          )
        )}
      </div>

      {summary.bookable && (
        <dialog ref={sheetRef} aria-labelledby={titleId} data-ah="booking-sheet" className="ah-sheet">
          <div className="flex max-h-[88dvh] flex-col">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-2">
              <h2 id={titleId} className="text-lg">
                {t("detail.booking.title")}
              </h2>
              <button type="button" className="ah-icon-btn" aria-label={t("detail.booking.close")} onClick={() => sheetRef.current?.close()}>
                <XIcon />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden p-4">
              <Cancellation cancellation={summary.cancellation} />
              <BookingBody summary={summary}>
                <Widget mode="sheet" months={1} scrollClass="flex min-w-0 flex-col" />
              </BookingBody>
            </div>
            {summary.availability && (
              <div className="shrink-0 border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <SheetFooter />
              </div>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}

/** The sheet's pinned footer sits outside the scroll area; on "choose first" it scrolls the results into view. */
function SheetFooter() {
  return (
    <BookingFooter
      onNeedsSelection={() => {
        const sheet = document.querySelector<HTMLElement>('[data-ah="booking-sheet"] [data-ah="availability-results"]');
        sheet?.scrollIntoView({ block: "start", behavior: "smooth" });
        sheet?.focus({ preventScroll: true });
      }}
    />
  );
}
