"use client";

import type { ReactNode } from "react";
import { useListingNav } from "./ListingNavProvider";

/** Keeps current results visible (dimmed) while new ones load — no layout jump, no blank page. */
export function ResultsRegion({ children }: { children: ReactNode }) {
  const { isPending } = useListingNav();
  return (
    <div aria-busy={isPending} className={`transition-opacity duration-200 ${isPending ? "opacity-50" : "opacity-100"}`}>
      {children}
    </div>
  );
}
