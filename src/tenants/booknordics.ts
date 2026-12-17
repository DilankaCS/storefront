import type { TenantConfig } from "./types";

/**
 * BookNordics — our own (first-party) tenant.
 * Uses the AdventureHub default ("common") theme almost unchanged.
 */
export const booknordics: TenantConfig = {
  slug: "booknordics",
  name: "BookNordics",
  identity: {
    logoText: "BookNordics",
    // Placeholder photo (picsum) until real brand imagery is supplied
    heroImage: { src: "https://picsum.photos/id/1018/1920/900", alt: "" },
  },
  locale: { lang: "en", locale: "en-GB", country: "NO", currency: "EUR" },
  contact: { email: "help@booknordics.example", phone: "+47 21 00 00 00" },
  catalog: {
    categories: ["nature", "adventure", "city", "food", "culture"],
  },
  features: { promoCodes: true },
  content: {
    dictionary: {
      "listing.title": "Things to do in the Nordics",
      "listing.subtitle": "Fjords, cities, food and adventure across Norway, Sweden, Finland, Denmark and Iceland.",
    },
  },
};
