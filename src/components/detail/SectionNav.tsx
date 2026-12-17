"use client";

import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";

/**
 * In-page section links (only for blocks that render). Sticky under the header; scrolls sideways on mobile.
 * Highlights the section in view. Look: --ah-section-nav-* tokens.
 */
export function SectionNav({ items }: { items: { id: string; label: string }[] }) {
  const t = useT();
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)).filter((el): el is HTMLElement => !!el);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  return (
    <nav
      data-ah="section-nav"
      aria-label={t("detail.sections")}
      className="sticky top-16 z-20 -mx-4 px-4 md:-mx-6 md:px-6 lg:top-[calc(4rem+var(--ah-detail-bar-h,0rem))]"
      // The background reaches into the page gutter so content on the column edge (timeline dots) never shows
      // beside it; the divider line stays on the inner row, aligned with the content.
      style={{ background: "var(--ah-section-nav-bg)", translate: "0 var(--ah-detail-release, 0px)" }}
    >
      <ul className="flex gap-6 overflow-x-auto border-b [scrollbar-width:none]" style={{ borderColor: "var(--ah-section-nav-border)" }}>
        {items.map((item) => {
          const isActive = item.id === active;
          return (
            <li key={item.id} className="shrink-0">
              <a
                href={`#${item.id}`}
                aria-current={isActive ? "true" : undefined}
                onClick={(e) => {
                  const target = document.getElementById(item.id);
                  if (!target) return;
                  e.preventDefault();
                  target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
                  target.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
                  history.replaceState(null, "", `#${item.id}`);
                }}
                className="flex min-h-12 items-center border-b-2 text-sm font-semibold"
                style={{
                  color: isActive ? "var(--ah-section-nav-active-text)" : "var(--ah-section-nav-text)",
                  borderColor: isActive ? "var(--ah-section-nav-active-border)" : "transparent",
                }}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
