"use client";

import Link from "next/link";
import { BasketIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { useBasket } from "./basket-store";

/** Header basket icon with the item count (UX_GUIDELINES §3.1: always visible when the basket is on). */
export function BasketLink({ tenant, href }: { tenant: string; href: string }) {
  const t = useT();
  const basket = useBasket(tenant);
  const count = basket?.lines.length ?? 0;
  return (
    <Link href={href} className="ah-icon-btn relative" aria-label={t.plural("nav.basket", count)} data-ah-part="basket">
      <BasketIcon size={22} />
      {count > 0 && (
        // key: replays the small pop each time the count changes (off with reduced motion)
        <span
          key={count}
          aria-hidden="true"
          className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-badge bg-primary px-1 text-xs font-semibold text-on-primary motion-safe:animate-[ah-pop_300ms_ease-out]"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
