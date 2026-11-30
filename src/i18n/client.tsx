"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Dictionary } from "./en";
import { createT, type T } from "./translate";

type TenantClientContext = {
  dictionary: Dictionary;
  locale: string;
  currency: string;
};

const Ctx = createContext<TenantClientContext | null>(null);

/** Gives client components the tenant's dictionary and locale. */
export function TenantClientProvider({
  dictionary,
  locale,
  currency,
  children,
}: TenantClientContext & { children: ReactNode }) {
  const value = useMemo(() => ({ dictionary, locale, currency }), [dictionary, locale, currency]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function useTenantClient(): TenantClientContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useT / useTenantLocale must be used inside <TenantClientProvider>");
  return ctx;
}

export function useT(): T {
  const { dictionary, locale } = useTenantClient();
  return useMemo(() => createT(dictionary, locale), [dictionary, locale]);
}

export function useTenantLocale() {
  const { locale, currency } = useTenantClient();
  return { locale, currency };
}
