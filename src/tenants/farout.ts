import type { TenantConfig } from "./types";

/**
 * FarOut — first external tenant ("guinea pig").
 * Look derived from their current website screenshots (docs/reference/) —
 * VALUES ARE ESTIMATES, confirm against the official FarOut brand guidelines.
 * Proves: outline square buttons, teal palette, humanist sans, flat grey cards.
 */
export const farout: TenantConfig = {
  slug: "farout",
  name: "FarOut",
  identity: {
    logoText: "FarOut",
    // TODO: replace with FarOut's real website URL (see docs/KNOWN_GAPS.md)
    website: { url: "https://farout.example", label: "FarOut" },
    // Placeholder photo (picsum) — FarOut's site leads with big Arctic photography; swap for their real imagery
    heroImage: { src: "https://picsum.photos/id/1036/1920/900", alt: "" },
  },
  locale: { lang: "en", locale: "en-GB", country: "NO", currency: "NOK" },
  // TODO: replace with FarOut's real contact details (sample values)
  contact: { email: "bookings@farout.example", phone: "+47 77 00 00 00" },
  theme: {
    colors: {
      bg: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceMuted: "#F3F3F3",
      text: "#2B2B2B",
      textMuted: "#4F5B5C",
      heading: "#24585A",
      border: "#DDE2E2",
      borderStrong: "#AEB9B9",
      primary: "#24585A",
      primaryHover: "#1A4244",
      primarySoft: "#E6EFEE",
      focus: "#24585A",
      price: "#24585A",
    },
    typography: {
      body: { family: "Open Sans", fallback: "system-ui, sans-serif", googleWeights: [400, 600, 700] },
      heading: { family: "Open Sans", fallback: "system-ui, sans-serif", googleWeights: [400, 600, 700] },
      headingWeight: "700",
      headingTracking: "0",
    },
    shape: { control: "0px", button: "0px", card: "0px", badge: "0px" },
    elevation: { card: "none", cardHover: "0 6px 20px rgba(36, 88, 90, 0.12)" },
  },
  components: {
    button: {
      tokens: {
        // Outline buttons, filled on hover — as on farout's site
        primaryBg: "transparent",
        primaryText: "var(--ah-color-primary)",
        primaryBorder: "var(--ah-color-primary)",
        primaryBgHover: "var(--ah-color-primary)",
        primaryTextHover: "var(--ah-color-on-primary)",
        weight: "400",
      },
    },
    productCard: {
      tokens: { bg: "var(--ah-color-surface-muted)", border: "transparent", imageRatio: "3 / 2" },
      slots: { rating: true },
    },
    chip: { tokens: { bg: "var(--ah-color-surface)", border: "var(--ah-color-primary)" } },
    // Flat, like their cards: no shadows, grey summary panel
    basketItem: { tokens: { shadow: "none" } },
    basketSummary: { tokens: { bg: "var(--ah-color-surface-muted)", border: "transparent", shadow: "none" } },
    orderSummary: { tokens: { bg: "var(--ah-color-surface-muted)", border: "transparent", shadow: "none" } },
  },
  catalog: {
    categories: ["northern-lights", "wildlife", "winter", "culture", "boat"],
  },
  content: {
    dictionary: {
      "listing.title": "Arctic activities",
      "listing.subtitle": "Northern Lights, whales and winter adventures across Arctic Norway, Sweden and Finland.",
    },
  },
};
