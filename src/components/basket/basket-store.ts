"use client";

import { useSyncExternalStore } from "react";
import type { AppliedPromo, BasketLine } from "@/data/types";

/**
 * The basket's lines, kept in the browser per tenant (docs/ux/basket.md, docs/HANDOFF.md seam 3).
 * Prices, holds and promo checks come from the basket service; this only remembers what's in the basket,
 * so it survives refresh and new tabs. If storage is blocked (private mode), it lasts for this page only.
 * A real API may keep the basket server-side: then only this file changes.
 */

export type StoredBasket = { lines: BasketLine[]; promo: AppliedPromo | null };

const EMPTY: StoredBasket = { lines: [], promo: null };
const key = (tenant: string) => `ah-basket:v1:${tenant}`;

const listeners = new Set<() => void>();
const memory = new Map<string, string>(); // fallback when localStorage is unavailable
const parsed = new Map<string, { raw: string | null; value: StoredBasket }>();

function readRaw(tenant: string): string | null {
  try {
    return window.localStorage.getItem(key(tenant));
  } catch {
    return memory.get(key(tenant)) ?? null;
  }
}

function isBasket(v: unknown): v is StoredBasket {
  return typeof v === "object" && v !== null && Array.isArray((v as StoredBasket).lines);
}

/** Cached by the raw string, so useSyncExternalStore gets a stable snapshot. */
export function readBasket(tenant: string): StoredBasket {
  const raw = readRaw(tenant);
  const cached = parsed.get(tenant);
  if (cached && cached.raw === raw) return cached.value;
  let value = EMPTY;
  try {
    const data: unknown = raw ? JSON.parse(raw) : null;
    if (isBasket(data)) value = { lines: data.lines, promo: data.promo ?? null };
  } catch {
    value = EMPTY;
  }
  parsed.set(tenant, { raw, value });
  return value;
}

export function writeBasket(tenant: string, update: (b: StoredBasket) => StoredBasket) {
  const next = JSON.stringify(update(readBasket(tenant)));
  try {
    window.localStorage.setItem(key(tenant), next);
  } catch {
    memory.set(key(tenant), next);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed the basket.
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key.startsWith("ah-basket:")) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The tenant's basket, or null before the browser has read it (server render and first paint). */
export function useBasket(tenant: string): StoredBasket | null {
  return useSyncExternalStore(
    subscribe,
    () => readBasket(tenant),
    () => null,
  );
}

/* ---------------------------------------------------------------- Mutations */

/** Adds a line, or replaces the line being edited / the line for the same option (in place). */
export function putLine(tenant: string, line: BasketLine, replaceId?: string): "added" | "updated" {
  let result: "added" | "updated" = "added";
  writeBasket(tenant, (b) => {
    const edited = replaceId ? b.lines.findIndex((l) => l.id === replaceId) : -1;
    const index = edited !== -1 ? edited : b.lines.findIndex((l) => l.request.optionId === line.request.optionId);
    if (index === -1) return { ...b, lines: [line, ...b.lines] };
    // Replacing a line whose hold had ended is "added again", not an edit.
    result = new Date(b.lines[index].holdUntil).getTime() > Date.now() ? "updated" : "added";
    const lines = [...b.lines];
    lines[index] = line;
    // Editing onto an option that already has its own line: keep one line only.
    return { ...b, lines: lines.filter((l, i) => i === index || l.request.optionId !== line.request.optionId) };
  });
  return result;
}

export function updateLine(tenant: string, line: BasketLine) {
  writeBasket(tenant, (b) => ({ ...b, lines: b.lines.map((l) => (l.id === line.id ? line : l)) }));
}

export function removeLine(tenant: string, id: string) {
  writeBasket(tenant, (b) => ({ ...b, lines: b.lines.filter((l) => l.id !== id) }));
}

/** Puts a removed line back at its old position. */
export function restoreLine(tenant: string, line: BasketLine, index: number) {
  writeBasket(tenant, (b) => {
    if (b.lines.some((l) => l.id === line.id)) return b;
    const lines = [...b.lines];
    lines.splice(Math.min(index, lines.length), 0, line);
    return { ...b, lines };
  });
}

export function setPromo(tenant: string, promo: AppliedPromo | null) {
  writeBasket(tenant, (b) => ({ ...b, promo }));
}
