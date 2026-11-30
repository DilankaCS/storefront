"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useOptimistic, useTransition, type ReactNode } from "react";
import type { SortKey } from "@/data/types";
import { listingHref, type ListingQuery } from "@/lib/listing-query";

type ListingNav = {
  /** Current query, optimistically updated the moment the user changes something. */
  query: ListingQuery;
  isPending: boolean;
  /** Applies a change to the URL. Any change except paging returns to page 1. */
  navigate: (patch: Partial<ListingQuery>) => void;
};

const Ctx = createContext<ListingNav | null>(null);

export function ListingNavProvider({
  query,
  basePath,
  defaultSort,
  children,
}: {
  query: ListingQuery;
  basePath: string;
  defaultSort: SortKey;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticQuery, setOptimisticQuery] = useOptimistic(query);

  const navigate = useCallback(
    (patch: Partial<ListingQuery>) => {
      const next: ListingQuery = { ...optimisticQuery, page: 1, ...patch };
      startTransition(() => {
        setOptimisticQuery(next);
        // push (not replace) so the browser Back button steps back through searches and filters
        router.push(listingHref(basePath, next, defaultSort), { scroll: false });
      });
    },
    [optimisticQuery, setOptimisticQuery, router, basePath, defaultSort],
  );

  const value = useMemo(() => ({ query: optimisticQuery, isPending, navigate }), [optimisticQuery, isPending, navigate]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useListingNav(): ListingNav {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useListingNav must be used inside <ListingNavProvider>");
  return ctx;
}
