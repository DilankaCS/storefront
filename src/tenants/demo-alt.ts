import type { TenantConfig } from "./types";

/**
 * demo-alt — a deliberately DIFFERENT fictional tenant with no website of its own.
 * Exists to prove nothing in the Storefront is FarOut- or BookNordics-shaped:
 * serif headings, warm palette, pill buttons, rounded cards, spacious density,
 * different categories, fewer sort options, no ratings on cards.
 */
export const demoAlt: TenantConfig = {
  slug: "demo-alt",
  name: "Wildtrail Adventures",
  identity: { logoText: "Wildtrail" },
  locale: { lang: "en", locale: "en-IE", currency: "EUR" },
  contact: { email: "hello@wildtrail.example" },
  theme: {
    colors: {
      bg: "#FFF8F3",
      surface: "#FFFFFF",
      surfaceMuted: "#FBEDE3",
      text: "#2E2420",
      textMuted: "#6B5A52",
      heading: "#3B1F12",
      border: "#EEDFD3",
      borderStrong: "#D2BBAA",
      primary: "#C2410C",
      primaryHover: "#9A3412",
      primarySoft: "#FDE7DA",
      focus: "#9A3412",
      price: "#3B1F12",
    },
    typography: {
      body: { family: "DM Sans", fallback: "system-ui, sans-serif", googleWeights: [400, 500, 700] },
      heading: { family: "Fraunces", fallback: "Georgia, serif", googleWeights: [600, 700] },
      headingWeight: "600",
      headingTracking: "-0.015em",
    },
    shape: { control: "14px", button: "999px", card: "22px", badge: "999px", image: "16px" },
    layout: { density: "spacious" },
  },
  components: {
    header: { tokens: { bg: "var(--ah-color-bg)", border: "transparent" } },
    // No photo: proves the intro works as a soft brand-tinted band too
    pageIntro: { variants: { layout: "tinted" } },
    productCard: {
      tokens: { border: "transparent", imageRatio: "1 / 1" },
      slots: { rating: false, description: false },
    },
    basketItem: { tokens: { border: "transparent" } },
    basketSummary: { tokens: { border: "transparent", bg: "var(--ah-color-surface-muted)" } },
    orderSummary: { tokens: { border: "transparent", bg: "var(--ah-color-surface-muted)" } },
  },
  catalog: {
    categories: ["hiking", "water", "climbing", "cycling"],
    sortOptions: ["recommended", "price-asc", "duration-asc"],
    pageSize: 6,
  },
  content: {
    dictionary: {
      "listing.title": "Find your next adventure",
      "listing.subtitle": "Guided outdoor days in the Alps and the Mediterranean.",
      "nav.activities": "Adventures",
      "results.count.one": "{count} adventure",
      "results.count.other": "{count} adventures",
      "empty.title": "No adventures match your search",
      "detail.back": "Back to adventures",
      "detail.section.description": "About this adventure",
      "detail.seeSimilar": "See similar adventures",
      "detail.booking.title": "Book this adventure",
      "detail.notFound.title": "We couldn’t find this adventure",
      "detail.notFound.cta": "Browse adventures",
      "detail.error.title": "We couldn’t load this adventure",
      "basket.empty.cta": "Browse adventures",
      "basket.addMore": "Add another adventure",
    },
  },
  features: { reviews: false, promoCodes: true },
};
