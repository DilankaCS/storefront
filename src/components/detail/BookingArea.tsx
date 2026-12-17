"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { AvailabilityProvider, useAvailability, type AvailabilityPrefill, type AvailabilityProduct, type ResolvedBooking } from "@/components/booking/AvailabilityProvider";
import { AvailabilityResults } from "@/components/booking/AvailabilityResults";
import { BookingFooter } from "@/components/booking/BookingFooter";
import { BookingQuestions } from "@/components/booking/BookingQuestions";
import { ParticipantsField } from "@/components/booking/ParticipantsField";
import { WhenField, type PanelMode, type WhenFieldHandle } from "@/components/booking/WhenField";
import { XIcon } from "@/components/icons";
import type { AvailabilityDefinition } from "@/data/product-types";
import { useT } from "@/i18n/client";
import type { AvailabilityConfig, BookingPlacement } from "@/tenants/types";

/** ?from=&guests= from the URL (INFORMATION_ARCHITECTURE §5), plus the basket line being edited. Unknown or bad values are ignored. */
export type BookingPrefill = AvailabilityPrefill & { to?: string; /** Adding again after a hold ended: normal "Add to basket" label. */ addAgain?: boolean };

export type BookingSummary = {
  product: AvailabilityProduct;
  /** Pre-formatted price parts (formatted on the server with the tenant locale). */
  price: { isFrom: boolean; amount: string; basis: string };
  bookable: boolean;
  /** Availability step for this product type; missing = not bookable online yet. */
  availability?: AvailabilityDefinition;
  availabilityConfig: AvailabilityConfig;
  /** Label of the final CTA once a time is picked: "Add to basket" (basket on) or "Book now". */
  ctaLabel: string;
  /** Participant groups, limits and questions for this product (defaults applied). */
  booking: ResolvedBooking;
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
    <AvailabilityProvider def={summary.availability} config={summary.availabilityConfig} product={summary.product} booking={summary.booking} prefill={summary.prefill}>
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
function Widget({ mode, months, scrollClass, footerClass, ctaLabel }: { mode: PanelMode; months: number; scrollClass: string; footerClass?: string; ctaLabel: string }) {
  const results = useRef<HTMLDivElement>(null);
  const questions = useRef<HTMLDivElement>(null);
  const { when: whenValue } = useAvailability();
  const pickDateFirst = whenValue.kind === "chip" && !!whenValue.auto;
  const when = useRef<WhenFieldHandle>(null);
  return (
    <>
      {/* Order: date picker → date strip → times (or rates) → who's going → questions → total + Continue. */}
      <div className="shrink-0">
        <WhenField ref={when} mode={mode} months={months} />
      </div>
      <div className={scrollClass}>
        <AvailabilityResults ref={results} onMoreDates={() => when.current?.open()} />
      </div>
      <ParticipantsField />
      <BookingQuestions ref={questions} />
      {footerClass !== undefined && (
        <div data-ah-part="pinned-footer" className={footerClass}>
          <BookingFooter
            ctaLabel={ctaLabel}
            onNeedsSelection={() => {
              // No date yet: open the date panel. Otherwise point at the times.
              if (pickDateFirst) return when.current?.open();
              results.current?.scrollIntoView({ block: "nearest" });
              results.current?.focus({ preventScroll: true });
            }}
            onNeedsAnswers={(id) => focusQuestion(questions.current, id)}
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
  const headingId = useId();
  const sticky = placement === "sticky-sidebar";
  const cardRef = useRef<HTMLDivElement>(null);

  // Keep the total + CTA on screen wherever the card sits: its height is capped to the space between its
  // top edge and the bottom of the window (at the top of the page it sits lower than when stuck).
  // At the end of the page the column runs out and the card starts scrolling away; the summary card and the
  // section links then move up by the same amount (--ah-detail-release), so the whole sticky stack leaves
  // together and the card is never covered or squeezed.
  useEffect(() => {
    const el = cardRef.current;
    if (!sticky || !el) return;
    let frame = 0;
    const aside = el.parentElement!;
    const root = aside.closest<HTMLElement>('[data-ah="product-detail"]');
    const fit = () => {
      frame = 0;
      const stuckTop = parseFloat(getComputedStyle(aside).top) || 0;
      const rectTop = aside.getBoundingClientRect().top;
      // How far the end of the column has pushed the card above its sticky place (0 while it's stuck).
      const release = aside.offsetParent ? Math.max(0, stuckTop - rectTop) : 0;
      root?.style.setProperty("--ah-detail-release", `${-release}px`);
      // Size from its sticky place, so the card keeps its height while it scrolls away.
      const top = Math.max(stuckTop, rectTop);
      const maxHeight = `${Math.max(320, window.innerHeight - top - 16)}px`;
      if (el.style.maxHeight !== maxHeight) {
        el.style.maxHeight = maxHeight;
        schedule(); // the new height moves where the column end pushes the card: measure again next frame
      }
      // Focus never lands under the pinned total + CTA (WCAG 2.4.11): scrolling into view stops above it.
      const footer = el.querySelector<HTMLElement>('[data-ah-part="pinned-footer"]');
      el.style.scrollPaddingBottom = footer ? `${footer.offsetHeight + 8}px` : "";
      hint();
    };
    // "More below": a fade above the pinned footer while the card has content scrolled out of sight.
    const hint = () => {
      el.dataset.more = String(el.scrollHeight - el.scrollTop - el.clientHeight > 2);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(fit);
    };
    fit();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    el.addEventListener("scroll", hint, { passive: true });
    // The card's content changes size (a date picked, times loaded): re-measure without waiting for a scroll.
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      el.removeEventListener("scroll", hint);
    };
  }, [sticky]);

  return (
    <aside
      data-ah="booking-card"
      data-ah-variant={placement}
      aria-labelledby={headingId}
      className={`hidden lg:z-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:self-start ${sticky ? "lg:sticky lg:top-[var(--ah-detail-sticky-top)]" : ""}`}
    >
      {/* Below the sticky summary band (z-20): at the end of the page the card scrolls up under it, never over it. */}
      {/* The whole card scrolls inside itself when the screen is short; the total + Continue stay pinned
          to its bottom edge. The date panel is a top-layer dialog, so this scroll box never clips it. */}
      <div
        ref={cardRef}
        className="flex flex-col gap-4 overflow-y-auto overflow-x-hidden overscroll-contain border p-6 pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          background: "var(--ah-booking-card-bg)",
          borderColor: "var(--ah-booking-card-border)",
          boxShadow: "var(--ah-booking-card-shadow)",
          borderRadius: "var(--ah-booking-card-radius)",
        }}
      >
        <h2 id={headingId} data-ah-part="title" className="shrink-0 text-xl">
          {t("detail.booking.title")}
        </h2>
        <BookingBody summary={summary}>
          <Widget
            mode="popover"
            months={summary.availabilityConfig.monthsDesktop}
            scrollClass="min-w-0"
            ctaLabel={summary.ctaLabel}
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
              <BookingBody summary={summary}>
                <Widget mode="sheet" months={1} scrollClass="flex min-w-0 flex-col" ctaLabel={summary.ctaLabel} />
              </BookingBody>
            </div>
            {summary.availability && (
              <div className="shrink-0 border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <SheetFooter ctaLabel={summary.ctaLabel} />
              </div>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}

/** The sheet's pinned footer sits outside the scroll area; on "choose first" it scrolls the results into view. */
function SheetFooter({ ctaLabel }: { ctaLabel: string }) {
  const { when } = useAvailability();
  const pickDateFirst = when.kind === "chip" && !!when.auto;
  return (
    <BookingFooter
      ctaLabel={ctaLabel}
      onNeedsSelection={() => {
        if (pickDateFirst) return document.querySelector<HTMLButtonElement>('[data-ah="booking-sheet"] [data-ah="when-field"] button')?.click();
        const sheet = document.querySelector<HTMLElement>('[data-ah="booking-sheet"] [data-ah="availability-results"]');
        sheet?.scrollIntoView({ block: "start", behavior: "smooth" });
        sheet?.focus({ preventScroll: true });
      }}
      onNeedsAnswers={(id) => focusQuestion(document.querySelector<HTMLElement>('[data-ah="booking-sheet"] [data-ah="booking-questions"]'), id)}
    />
  );
}

/** Moves focus to an unanswered question (its first radio or its select). */
function focusQuestion(container: HTMLElement | null, id: string) {
  const field = container?.querySelector<HTMLElement>(`[data-question="${id}"] select, [data-question="${id}"] input`);
  field?.scrollIntoView({ block: "center", behavior: "smooth" });
  field?.focus({ preventScroll: true });
}
