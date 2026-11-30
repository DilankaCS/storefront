"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { useT } from "@/i18n/client";

/** Auto-load this many batches; after that the user clicks "Show more", so the footer stays reachable. */
const AUTO_LOAD_BATCHES = 4;

/**
 * Infinite scroll for the results grid (UX_GUIDELINES §4.2).
 * - The URL's `page` = batches loaded, so Back / refresh / shared links restore the same list.
 * - Near the end of the list the next batch loads automatically (up to AUTO_LOAD_BATCHES).
 * - Always also a real "Show more" link: works without JS, by keyboard, and after the auto-load limit.
 * - When loaded by the button, focus moves to the first new card so keyboard users continue from there.
 * Loading more replaces the URL (no history entry per batch) and doesn't dim the existing results.
 */
export function LoadMore({
  loaded,
  total,
  page,
  nextHref,
  gridId,
}: {
  /** Items currently shown */
  loaded: number;
  total: number;
  /** Batches currently loaded */
  page: number;
  /** URL with page + 1 */
  nextHref: string;
  /** id of the results <ul>, to move focus to the first new card */
  gridId: string;
}) {
  const t = useT();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const sentinel = useRef<HTMLDivElement>(null);
  const focusFrom = useRef<number | null>(null);
  const hasMore = loaded < total;
  const auto = hasMore && page < AUTO_LOAD_BATCHES;

  const load = (viaButton: boolean) => {
    if (isPending) return;
    if (viaButton) focusFrom.current = loaded;
    startTransition(() => router.replace(nextHref, { scroll: false }));
  };

  // Auto-load when the sentinel nears the viewport. Re-created per batch, so it fires again if still visible.
  useEffect(() => {
    // No IntersectionObserver (very old browsers): the "Show more" link still works
    if (!auto || isPending || !sentinel.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          startTransition(() => router.replace(nextHref, { scroll: false }));
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [auto, isPending, nextHref, router]);

  // After a button load, focus the first new card's link
  useEffect(() => {
    if (focusFrom.current === null || loaded <= focusFrom.current) return;
    const link = document.querySelector<HTMLAnchorElement>(`#${gridId} > li:nth-child(${focusFrom.current + 1}) a`);
    focusFrom.current = null;
    link?.focus();
  }, [loaded, gridId]);

  return (
    // End of the list: action centred, progress count bottom-right (stacked and centred on phones)
    <div data-ah="load-more" className="mt-10 grid items-center gap-3 text-center sm:grid-cols-[1fr_auto_1fr]">
      <span aria-hidden="true" className="hidden sm:block" />
      {hasMore ? (
        <div className="flex flex-col items-center">
          <div ref={sentinel} aria-hidden="true" />
          <Link
            href={nextHref}
            replace
            scroll={false}
            onClick={(e) => {
              e.preventDefault();
              load(true);
            }}
            aria-disabled={isPending}
            className="ah-btn ah-btn-secondary min-w-48"
          >
            {isPending ? t("results.loadingMore") : t("results.showMore")}
          </Link>
        </div>
      ) : (
        <p className="text-sm font-medium">{t("results.allShown")}</p>
      )}
      <p data-ah-part="count" className="text-sm text-muted sm:justify-self-end">
        {t("results.progress", { loaded, total })}
      </p>
      <p role="status" className="sr-only">
        {isPending ? t("results.loadingMore") : ""}
      </p>
    </div>
  );
}
