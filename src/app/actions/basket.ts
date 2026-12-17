"use server";

import { basketService } from "@/data/services";
import type { AddLineResult, BasketLine, BasketLineRequest, PromoResult } from "@/data/types";
import { getTenantConfig } from "@/tenants";

/**
 * Server actions the basket calls from the browser. They only validate input and forward to the basket
 * service (seam 3), so swapping the mock for the AH API needs no change here.
 */

async function assertBasketTenant(tenant: string) {
  const config = await getTenantConfig(tenant);
  if (!config?.features.basket) throw new Error("Unknown tenant or basket switched off");
  return config;
}

const cleanRecord = <T extends number | string>(r: unknown, map: (v: unknown) => T | null): Record<string, T> =>
  Object.fromEntries(
    Object.entries(typeof r === "object" && r ? r : {}).flatMap(([k, v]) => {
      const value = map(v);
      return /^[\w-]{1,64}$/.test(k) && value !== null ? [[k, value]] : [];
    }),
  );

function cleanRequest(request: BasketLineRequest): BasketLineRequest {
  return {
    slug: String(request.slug).slice(0, 200),
    optionId: String(request.optionId).slice(0, 200),
    counts: cleanRecord(request.counts, (v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 0 && n <= 50 ? n : null;
    }),
    answers: cleanRecord(request.answers, (v) => (typeof v === "string" && v.length <= 64 ? v : null)),
  };
}

export async function addBasketLine(tenant: string, request: BasketLineRequest): Promise<AddLineResult> {
  await assertBasketTenant(tenant);
  return basketService.addLine(tenant, cleanRequest(request));
}

export async function recheckBasketLine(tenant: string, line: BasketLine): Promise<BasketLine> {
  await assertBasketTenant(tenant);
  return basketService.recheckLine(tenant, { ...line, request: cleanRequest(line.request) });
}

export async function extendBasketHold(tenant: string, line: BasketLine): Promise<BasketLine> {
  await assertBasketTenant(tenant);
  return basketService.extendHold(tenant, { ...line, request: cleanRequest(line.request) });
}

export async function checkPromoCode(tenant: string, code: string): Promise<PromoResult> {
  const config = await assertBasketTenant(tenant);
  if (!config.features.promoCodes) return { ok: false };
  return basketService.checkPromo(tenant, String(code).slice(0, 40));
}
