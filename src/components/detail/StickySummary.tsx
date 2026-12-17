"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Keeps the product summary card fixed under the site header on desktop (≥1024px) while the page scrolls.
 * It measures its own height into --ah-detail-bar-h on the page root, so the section links and the sticky
 * booking card always stack right below it, whatever the title length or tenant typography.
 * Mobile and short desktop windows (< 760px tall): not sticky (a tall sticky card would eat the screen).
 * The band behind the card uses --ah-product-summary-sticky-bg, so content scrolling underneath never shows
 * through the gap.
 */
export function StickySummary({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const root = el?.closest<HTMLElement>('[data-ah="product-detail"]');
    if (!el || !root) return;
    // Short desktop windows don't pin the card (globals.css), so it takes no room in the sticky stack there.
    const tall = window.matchMedia("(min-height: 47.5rem)");
    const measure = () => root.style.setProperty("--ah-detail-bar-h", tall.matches ? `${el.offsetHeight}px` : "0px");
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    tall.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      tall.removeEventListener("change", measure);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-ah-part="summary-sticky"
      // The band reaches into the page gutter (-mx-6 / px-6 = the container's 1.5rem padding), so content that
      // sits on the column edge (timeline dots, focus rings) is covered at the sides too.
      className="order-2 mt-5 lg:sticky lg:top-16 lg:z-20 lg:order-1 lg:-mx-6 lg:mt-0 lg:px-6 lg:pt-2 lg:pb-5"
      // Moves up with the booking card at the end of the page (set by BookingArea; 0 otherwise).
      style={{ background: "var(--ah-product-summary-sticky-bg)", translate: "0 var(--ah-detail-release, 0px)" }}
    >
      {children}
    </div>
  );
}
