"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addBasketLine, extendBasketHold, recheckBasketLine } from "@/app/actions/basket";
import { Notice, type NoticeTone } from "@/components/Notice";
import { ArrowLeftIcon, BasketIcon, PlusIcon } from "@/components/icons";
import type { BasketLine, BasketLineRequest } from "@/data/types";
import { useT, useTenantLocale } from "@/i18n/client";
import { formatClock } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import { basketTotals } from "@/lib/pricing";
import type { BasketConfig, BookingStepId } from "@/tenants/types";
import { JourneySteps } from "@/components/booking/JourneySteps";
import { putLine, removeLine, restoreLine, updateLine, useBasket } from "./basket-store";
import { BasketLineItem, WARNING_MS, type LineActivity } from "./BasketLineItem";
import { BasketBar, BasketSummary, type CheckoutState } from "./BasketSummary";

export type PendingAdd = { request: BasketLineRequest; edit?: string };

type PageNotice = { tone: NoticeTone; text: string; link?: { href: string; label: string } } | null;

const TICK_MS = 10_000;

/**
 * Basket page (docs/ux/basket.md).
 * - Arriving from the booking widget (`pendingAdd`): the URL is cleaned first (refresh / Back never add
 *   twice), then the line is priced and held by the basket service, and added or updated in place.
 * - Each line is held (30 min in the mock). While held, nothing is re-checked. When a hold ends, the line
 *   stays visible but can't be booked ("Hold ended at 11:25 · Add again"): it's left out of the total and of
 *   checkout, and added again from the product page (a fresh hold that replaces it). That
 *   line is checked once: held again, price changed, or no longer available.
 * - Remove → an inline "Removed · Undo" row that stays until the page is left (no timeout).
 */
export function BasketView({
  tenant,
  config,
  promoCodes,
  pendingAdd,
  website,
  steps,
}: {
  tenant: string;
  config: BasketConfig;
  promoCodes: boolean;
  pendingAdd: PendingAdd | null;
  website?: { url: string; label: string };
  /** Booking journey from tenant config; the basket is the current step. */
  steps: BookingStepId[];
}) {
  const t = useT();
  const { locale, currency } = useTenantLocale();
  const basket = useBasket(tenant);
  const lines = useMemo(() => basket?.lines ?? [], [basket]);
  const promo = basket?.promo ?? null;

  const [now, setNow] = useState(0);
  const [activity, setActivity] = useState<Record<string, LineActivity>>({});
  const [removed, setRemoved] = useState<{ line: BasketLine; index: number }[]>([]);
  const [adding, setAdding] = useState(!!pendingAdd);
  const [notice, setNotice] = useState<PageNotice>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState({ text: "", n: 0 });
  const [ctaOnScreen, setCtaOnScreen] = useState(false);
  const handledAdd = useRef(false);
  const inFlight = useRef(new Set<string>());
  const warned = useRef(new Set<string>());
  const endedSeen = useRef(new Set<string>());
  const focusAfterRender = useRef<string | null>(null);
  const ctaRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);

  const announce = useCallback((text: string) => setAnnouncement((a) => ({ text, n: a.n + 1 })), []);
  const price = useCallback((n: number) => formatPrice(n, locale, currency), [locale, currency]);
  const setLineActivity = useCallback((id: string, value: LineActivity) => setActivity((a) => ({ ...a, [id]: value })), []);

  // Clock for hold times. Starts after mount (the server doesn't know the visitor's time).
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, TICK_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  // Arriving from the booking widget: add (or update) the line once.
  useEffect(() => {
    if (!pendingAdd || handledAdd.current) return;
    handledAdd.current = true;
    window.history.replaceState(window.history.state, "", `/${tenant}/basket`);
    const productHref = `/${tenant}/products/${pendingAdd.request.slug}`;
    addBasketLine(tenant, pendingAdd.request)
      .then((result) => {
        if (result.ok) {
          const kind = putLine(tenant, result.line, pendingAdd.edit);
          const text = t(kind === "added" ? "basket.added" : "basket.updated", { title: result.line.product.title });
          setHighlightId(result.line.id);
          setNotice({ tone: "success", text });
          announce(text);
        } else {
          const text = t(result.reason === "unavailable" ? "basket.addUnavailable" : "basket.addFailed");
          setNotice({ tone: "danger", text, link: { href: productHref, label: t("basket.backToProduct") } });
          announce(text);
        }
      })
      .catch(() => {
        const text = t("basket.addFailed");
        setNotice({ tone: "danger", text, link: { href: productHref, label: t("basket.backToProduct") } });
        announce(text);
      })
      .finally(() => setAdding(false));
  }, [pendingAdd, tenant, t, announce]);

  /** Checks a line again. While it runs, an ended hold already reads as "Checking…" (derived below). */
  const runRecheck = useCallback(
    (line: BasketLine) => {
      if (inFlight.current.has(line.id)) return;
      inFlight.current.add(line.id);
      recheckBasketLine(tenant, line)
        .then((fresh) => {
          updateLine(tenant, fresh);
          setLineActivity(line.id, null);
          warned.current.delete(line.id);
          endedSeen.current.delete(line.id);
          const title = line.product.title;
          if (fresh.status === "datePassed") announce(`${title}: ${t("basket.datePassed")}`);
          else if (fresh.status === "unavailable") announce(`${title}: ${t("basket.unavailable")}`);
          else if (fresh.price.total !== line.price.total) announce(`${title}: ${t("basket.priceChanged")}`);
          else announce(t("basket.heldAgain", { title, time: formatClock(fresh.holdUntil, locale) }));
        })
        .catch(() => setLineActivity(line.id, "checkError"))
        .finally(() => inFlight.current.delete(line.id));
    },
    [tenant, t, locale, announce, setLineActivity],
  );

  /** "Try again" after a failed check. */
  const retry = (line: BasketLine) => {
    setLineActivity(line.id, "checking");
    runRecheck(line);
  };

  // A hold has ended (e.g. the traveller was away): tell them once. The line stays, can't be booked, until added again.
  useEffect(() => {
    if (!now) return;
    const ended = lines.filter((l) => l.status === "held" && new Date(l.holdUntil).getTime() <= now && !endedSeen.current.has(l.id));
    if (!ended.length) return;
    ended.forEach((l) => endedSeen.current.add(l.id));
    announce(ended.length === 1 ? t("basket.hold.endedSr", { title: ended[0].product.title }) : t.plural("basket.hold.endedPage", ended.length));
  }, [now, lines, t, announce]);

  // Announce a hold warning once per line (not every minute).
  useEffect(() => {
    if (!now) return;
    for (const line of lines) {
      const left = new Date(line.holdUntil).getTime() - now;
      if (line.status === "held" && left > 0 && left <= WARNING_MS && !warned.current.has(line.id)) {
        warned.current.add(line.id);
        announce(t.plural("basket.hold.warning", Math.ceil(left / 60_000)));
      }
    }
  }, [now, lines, t, announce]);

  // Focus after remove (→ Undo) and undo (→ that line's Remove).
  useEffect(() => {
    if (!focusAfterRender.current) return;
    const el = document.getElementById(focusAfterRender.current);
    if (el) {
      el.focus();
      focusAfterRender.current = null;
    }
  });

  // The mobile bar hides while the summary's own checkout button is on screen.
  const hasLines = lines.length > 0;
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setCtaOnScreen(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [hasLines]);

  const extend = useCallback(
    async (line: BasketLine) => {
      setLineActivity(line.id, "extending");
      try {
        const fresh = await extendBasketHold(tenant, line);
        updateLine(tenant, fresh);
        warned.current.delete(line.id);
        setLineActivity(line.id, null);
        announce(t("basket.hold.extended", { title: line.product.title, time: formatClock(fresh.holdUntil, locale) }));
      } catch {
        setLineActivity(line.id, "checkError");
      }
    },
    [tenant, t, locale, announce, setLineActivity],
  );

  const remove = (line: BasketLine, index: number) => {
    const after = basketTotals(
      lines.filter((l) => l.id !== line.id),
      promo,
      now,
    );
    removeLine(tenant, line.id);
    setRemoved((r) => [...r.filter((x) => x.line.id !== line.id), { line, index }]);
    setHighlightId(null);
    focusAfterRender.current = `basket-undo-${line.id}`;
    announce(t("basket.removedSr", { title: line.product.title, total: price(after.total) }));
  };

  const undo = (entry: { line: BasketLine; index: number }) => {
    const after = basketTotals([...lines, entry.line], promo, now);
    restoreLine(tenant, entry.line, entry.index);
    setRemoved((r) => r.filter((x) => x.line.id !== entry.line.id));
    focusAfterRender.current = `basket-remove-${entry.line.id}`;
    announce(t("basket.restoredSr", { title: entry.line.product.title, total: price(after.total) }));
  };

  /* ---------------------------------------------------------------- Derived state */

  const totals = basketTotals(lines, promo, now);
  const holdEnded = (l: BasketLine) => l.status === "held" && now > 0 && new Date(l.holdUntil).getTime() <= now && activity[l.id] !== "checking";
  const endedLines = lines.filter(holdEnded);
  const checkingCount = lines.filter((l) => activity[l.id] === "checking").length;
  const blockedCount = lines.filter((l) => l.status !== "held").length;
  const failedCount = lines.filter((l) => activity[l.id] === "checkError" && !holdEnded(l)).length;
  const checkout: CheckoutState =
    blockedCount > 0
      ? { kind: "blocked", count: blockedCount }
      : totals.count === 0 && endedLines.length > 0
        ? { kind: "nothingHeld" }
        : failedCount > 0
          ? { kind: "checkFailed" }
          : checkingCount > 0
            ? { kind: "checking" }
            : { kind: "ready" };


  /** Checkout is blocked: take the traveller to the first line that needs them. */
  const goToProblem = () => {
    const item = document.querySelector<HTMLElement>(
      '[data-ah="basket-item"][data-ah-state="unavailable"], [data-ah="basket-item"][data-ah-state="datePassed"], [data-ah="basket-item"][data-ah-state="hold-ended"], [data-ah="basket-item"] [data-ah="notice"][data-ah-tone="danger"]',
    );
    const target = item?.closest<HTMLElement>('[data-ah="basket-item"]')?.querySelector<HTMLElement>('[data-ah-part="status"] button, [data-ah-part="actions"] a');
    target?.focus();
  };

  // Rows in order, with "Removed · Undo" rows back where the line was.
  type Row = { kind: "line"; line: BasketLine; index: number } | { kind: "removed"; entry: { line: BasketLine; index: number } };
  const rows: Row[] = lines.map((line, index) => ({ kind: "line", line, index }));
  for (const entry of [...removed].sort((a, b) => a.index - b.index)) rows.splice(Math.min(entry.index, rows.length), 0, { kind: "removed", entry });

  const productsHref = `/${tenant}/products`;
  const loading = basket === null || (adding && lines.length === 0);
  const empty = !loading && lines.length === 0;

  return (
    <div data-ah="basket" data-ah-variant-summary={config.summary} data-ah-variant-thumbnail={config.thumbnail} className="ah-container py-6 lg:py-10">
      {steps.includes("basket") && (
        <div className="mb-6 lg:mb-8">
          <JourneySteps tenant={tenant} steps={steps} current="basket" />
        </div>
      )}
      <h1 className="text-3xl">{t("basket.title")}</h1>

      {/* One polite live region for every basket event. The trailing space toggles so a repeat is re-read. */}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement.text}
        {announcement.n % 2 ? " " : ""}
      </p>

      {notice && (
        <Notice tone={notice.tone} className="mt-4" part="page-notice">
          <p className="font-medium">{notice.text}</p>
          {notice.link && (
            <Link href={notice.link.href} className="mt-1 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2">
              {notice.link.label}
            </Link>
          )}
        </Notice>
      )}

      {/* Back after a while with several ended holds: one place to fix them all. */}
      {!loading && endedLines.length >= 2 && (
        <Notice tone="warning" className="mt-4" part="hold-ended-page">
          <p className="font-medium">{t.plural("basket.hold.endedPage", endedLines.length)}</p>
          <p className="text-muted">{t("basket.hold.endedPageDetail")}</p>
        </Notice>
      )}

      {loading ? (
        <BasketSkeleton label={t(adding ? "basket.adding" : "basket.loading")} />
      ) : empty ? (
        <>
          {removed.length > 0 && (
            <ul className="mt-6 grid gap-4">
              {removed.map((entry) => (
                <RemovedRow key={entry.line.id} entry={entry} onUndo={() => undo(entry)} />
              ))}
            </ul>
          )}
          <EmptyBasket productsHref={productsHref} website={website} />
        </>
      ) : (
        <div className={`mt-6 grid gap-6 ${config.summary === "side" ? "lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8" : ""}`}>
          <section aria-labelledby="basket-items-title">
            <h2 id="basket-items-title" className="sr-only">
              {t("basket.items")}
            </h2>
            <ul className="grid gap-4" aria-busy={adding || undefined}>
              {adding && <SkeletonLine />}
              {rows.map((row) =>
                row.kind === "line" ? (
                  <BasketLineItem
                    key={row.line.id}
                    tenant={tenant}
                    line={row.line}
                    config={config}
                    now={now}
                    activity={activity[row.line.id] ?? null}
                    highlighted={row.line.id === highlightId}
                    onRemove={() => remove(row.line, row.index)}
                    onRetry={() => retry(row.line)}
                    onExtend={() => void extend(row.line)}
                  />
                ) : (
                  <RemovedRow key={`removed-${row.entry.line.id}`} entry={row.entry} onUndo={() => undo(row.entry)} />
                ),
              )}
            </ul>
            {/* Secondary button (never competes with checkout). Generic "product" wording: a basket can mix types. */}
            <Link href={productsHref} data-ah-part="add-more" className="ah-btn ah-btn-secondary mt-4 w-full sm:w-auto">
              <PlusIcon size={18} />
              {t("basket.addMore")}
            </Link>
          </section>

          <div className={config.summary === "side" ? "lg:sticky lg:top-20" : "w-full lg:ml-auto lg:max-w-md"}>
            <BasketSummary
              tenant={tenant}
              config={config}
              promoCodes={promoCodes}
              promo={promo}
              totals={totals}
              updating={checkingCount > 0}
              checkout={checkout}
              checkoutHref={`/${tenant}/checkout`}
              onBlocked={goToProblem}
              onAnnounce={announce}
              ctaRef={ctaRef}
            />
          </div>

          <BasketBar totals={totals} updating={checkingCount > 0} checkout={checkout} checkoutHref={`/${tenant}/checkout`} onBlocked={goToProblem} hidden={ctaOnScreen} />
        </div>
      )}
    </div>
  );
}

function RemovedRow({ entry, onUndo }: { entry: { line: BasketLine; index: number }; onUndo: () => void }) {
  const t = useT();
  return (
    <li data-ah="basket-removed">
      <Notice tone="info" icon={<BasketIcon size={18} />}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{t("basket.removed", { title: entry.line.product.title })}</span>
          <button
            id={`basket-undo-${entry.line.id}`}
            type="button"
            className="ah-btn ah-btn-ghost min-h-11 px-0 text-sm"
            aria-label={t("basket.undoLabel", { title: entry.line.product.title })}
            onClick={onUndo}
          >
            {t("basket.undo")}
          </button>
        </p>
      </Notice>
    </li>
  );
}

function EmptyBasket({ productsHref, website }: { productsHref: string; website?: { url: string; label: string } }) {
  const t = useT();
  return (
    <div data-ah="basket-empty" className="mt-6 rounded-card border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
      <BasketIcon size={40} className="mx-auto text-muted" aria-hidden="true" />
      <h2 className="mt-4 text-xl">{t("basket.empty.title")}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">{t("basket.empty.body")}</p>
      <div className="mt-6 flex flex-col items-center gap-2">
        <Link href={productsHref} className="ah-btn ah-btn-primary">
          {t("basket.empty.cta")}
        </Link>
        {website && (
          <a href={website.url} className="ah-btn ah-btn-ghost">
            <ArrowLeftIcon size={18} />
            {t("nav.backTo", { site: website.label })}
          </a>
        )}
      </div>
    </div>
  );
}

function SkeletonLine() {
  return (
    <li aria-hidden="true" className="flex gap-4 rounded-card border border-line bg-surface p-4">
      <div className="size-20 shrink-0 animate-pulse rounded-control bg-surface-muted sm:size-28" />
      <div className="grid flex-1 content-start gap-2">
        <div className="h-5 w-2/3 animate-pulse rounded-control bg-surface-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded-control bg-surface-muted" />
        <div className="h-4 w-1/3 animate-pulse rounded-control bg-surface-muted" />
      </div>
    </li>
  );
}

/** Loading: the same shape as the page (items + summary), so nothing jumps. */
export function BasketSkeleton({ label }: { label: string }) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8" aria-busy="true">
      <p className="sr-only">{label}</p>
      <ul className="grid content-start gap-4">
        <SkeletonLine />
        <SkeletonLine />
      </ul>
      <div aria-hidden="true" className="h-72 animate-pulse rounded-card bg-surface-muted" />
    </div>
  );
}
