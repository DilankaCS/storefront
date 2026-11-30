"use server";

import { availabilityService } from "@/data/services";
import type { AvailabilityQuery, AvailabilityResult, ReserveRequest, ReserveResult } from "@/data/types";
import { isISODate } from "@/lib/dates";
import { getTenantConfig } from "@/tenants";

/**
 * Server actions the booking widget calls from the browser. They only validate input and forward to
 * the availability service (seam 3), so swapping the mock for the AH API needs no change here.
 */

export async function fetchAvailability(query: AvailabilityQuery): Promise<AvailabilityResult> {
  if (!(await getTenantConfig(query.tenant))) throw new Error("Unknown tenant");
  if (![query.from, query.to, query.today].every(isISODate)) throw new Error("Invalid date");
  return availabilityService.getAvailability(query);
}

export async function reserveOption(request: ReserveRequest): Promise<ReserveResult> {
  if (!(await getTenantConfig(request.tenant))) throw new Error("Unknown tenant");
  return availabilityService.reserve({ ...request, participants: Math.max(1, Math.min(50, Math.floor(request.participants))) });
}
