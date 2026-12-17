import { mockAvailabilityService } from "./mock/availability";
import { mockBasketService } from "./mock/basket";
import { mockBookingService } from "./mock/bookings";
import { mockProductService } from "./mock/mock-product-service";
import type { AvailabilityService, BasketService, BookingService, ProductService } from "./types";

/**
 * SEAM 3 — data services (see docs/HANDOFF.md).
 * The UI imports services ONLY from here. To connect the real AdventureHub API,
 * implement the same interfaces in ./api/* and return them when DATA_SOURCE=api.
 */
const notImplemented = (name: string) =>
  new Error(`DATA_SOURCE=api is not implemented yet for ${name} — add an API adapter in src/data/api (see docs/HANDOFF.md).`);

function createProductService(): ProductService {
  if (process.env.DATA_SOURCE === "api") throw notImplemented("products");
  return mockProductService;
}

function createAvailabilityService(): AvailabilityService {
  if (process.env.DATA_SOURCE === "api") throw notImplemented("availability");
  return mockAvailabilityService;
}

function createBasketService(): BasketService {
  if (process.env.DATA_SOURCE === "api") throw notImplemented("basket");
  return mockBasketService;
}

function createBookingService(): BookingService {
  if (process.env.DATA_SOURCE === "api") throw notImplemented("bookings");
  return mockBookingService;
}

export const productService: ProductService = createProductService();
export const availabilityService: AvailabilityService = createAvailabilityService();
export const basketService: BasketService = createBasketService();
export const bookingService: BookingService = createBookingService();
