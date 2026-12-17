"use client";

import { useEffect, useState } from "react";
import { useBasket } from "@/components/basket/basket-store";
import type { AppliedPromo, BasketLine } from "@/data/types";
import { basketTotals, isPayable } from "@/lib/pricing";

export type CheckoutBasket =
  | { kind: "loading" }
  | { kind: "empty" }
  /** A line can't be booked as it is (unavailable, date passed or hold ended): it's fixed in the basket. */
  | { kind: "attention" }
  | { kind: "ready"; lines: BasketLine[]; promo: AppliedPromo | null; totals: ReturnType<typeof basketTotals>; holdUntil: string };

const TICK_MS = 30_000;

/**
 * The basket as checkout sees it (docs/ux/checkout.md §6). Totals come from basketTotals(), the same as the
 * basket page. Holds are judged against the clock, which starts after mount (the server doesn't know the
 * visitor's time) and ticks every 30 s; there's no "Keep holding" here in this round (KNOWN_GAPS).
 */
export function useCheckoutBasket(tenant: string): CheckoutBasket {
  const basket = useBasket(tenant);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, TICK_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (basket === null || now === 0) return { kind: "loading" };
  if (basket.lines.length === 0) return { kind: "empty" };
  if (basket.lines.some((l) => !isPayable(l, now))) return { kind: "attention" };
  const holdUntil = basket.lines.map((l) => l.holdUntil).sort()[0];
  return { kind: "ready", lines: basket.lines, promo: basket.promo, totals: basketTotals(basket.lines, basket.promo, now), holdUntil };
}
