/**
 * AdventureHub theme model.
 *
 * Layer 1+2 (`Theme`): global semantic tokens — colours, typography, shape, elevation, layout.
 * Layer 3 (`ComponentTokens`): per-component tokens. Defaults point at semantic tokens,
 * so a tenant that only sets brand colours still gets a coherent result, while a tenant
 * that wants e.g. outline buttons can override just the button tokens.
 *
 * Components must only read these via CSS variables (`--ah-*`) / the Tailwind names mapped
 * in globals.css. Never hardcode a colour, font or radius in a component.
 * See docs/THEMING.md.
 */

export type FontDef = {
  family: string;
  fallback: string;
  /** If set, the font is loaded from Google Fonts with these weights. */
  googleWeights?: number[];
};

export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  heading: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  primarySoft: string;
  focus: string;
  success: string;
  warning: string;
  danger: string;
  price: string;
  scrim: string;
  badgeBg: string;
  badgeText: string;
  /** Text placed on top of photos (always behind an overlay, see pageIntro.mediaOverlay). */
  onMedia: string;
};

export type Theme = {
  colors: ThemeColors;
  typography: {
    body: FontDef;
    heading: FontDef;
    headingWeight: string;
    headingTransform: "none" | "uppercase" | "capitalize";
    headingTracking: string;
    baseSize: string;
  };
  shape: {
    control: string;
    button: string;
    card: string;
    badge: string;
    image: string;
  };
  elevation: {
    card: string;
    cardHover: string;
  };
  layout: {
    containerMax: string;
    density: "compact" | "comfortable" | "spacious";
  };
};

export type ComponentTokens = {
  button: {
    primaryBg: string;
    primaryText: string;
    primaryBorder: string;
    primaryBgHover: string;
    primaryTextHover: string;
    secondaryBg: string;
    secondaryText: string;
    secondaryBorder: string;
    secondaryBgHover: string;
    weight: string;
    transform: string;
    tracking: string;
  };
  header: {
    bg: string;
    text: string;
    border: string;
  };
  productCard: {
    bg: string;
    border: string;
    titleColor: string;
    imageRatio: string;
    /** Gap between the card edge and the image ("0px" = full-bleed image, >0 = image framed by the card background) */
    imageInset: string;
    /** Corner radius of the image itself */
    imageRadius: string;
    /** Inner edge drawn over the image (inset box-shadow) so it looks set into the card; "none" to remove */
    imageEdge: string;
  };
  chip: {
    bg: string;
    text: string;
    border: string;
  };
  pageIntro: {
    bg: string;
    tintedBg: string;
    mediaOverlay: string;
    mediaMinHeight: string;
  };
  listing: {
    /** Cards per row on wide screens (≥1280px): "2" | "3" | "4". Narrower screens step down automatically. */
    columns: string;
  };
  searchBar: {
    bg: string;
    border: string;
    shadow: string;
    radius: string;
  };
  gallery: {
    radius: string;
    gap: string;
    /** Main image ratio on mobile (swipe strip) and in the single-hero layout. */
    imageRatio: string;
    /** Main image ratio in the desktop single-hero layout (wider, so the content stays near the fold). */
    heroRatio: string;
    lightboxBg: string;
    lightboxText: string;
  };
  bookingCard: {
    bg: string;
    border: string;
    shadow: string;
    radius: string;
  };
  bookingBar: {
    bg: string;
    border: string;
    shadow: string;
  };
  sectionNav: {
    bg: string;
    border: string;
    text: string;
    activeText: string;
    activeBorder: string;
  };
  /** Results map on the listing (mini map in the filter column, and the map view). Placeholder until a real map is plugged in. */
  resultsMap: {
    bg: string;
    /** Faint grid lines so the placeholder reads as a map. */
    gridLine: string;
    border: string;
    radius: string;
    /** Height of the map view. */
    height: string;
    /** Shape of the mini map in the filter column. */
    miniRatio: string;
    pinBg: string;
    pinText: string;
    pinBorder: string;
    pinActiveBg: string;
    pinActiveText: string;
    pinRadius: string;
  };
  mapPlaceholder: {
    bg: string;
    border: string;
    radius: string;
    ratio: string;
  };
  /** Product summary card (title, rating, facts, from-price) and its compact sticky bar. */
  productSummary: {
    bg: string;
    border: string;
    radius: string;
    shadow: string;
    /** Band behind the card while it is fixed (desktop); match the page background. */
    stickyBg: string;
  };
  /** Booking widget fields ("When", "Participants"). */
  bookingField: {
    bg: string;
    text: string;
    border: string;
    radius: string;
    /** Border of the date field while nothing is picked yet (the first step). */
    promptBorder: string;
  };
  /** Dropdown panels (the desktop "When" panel). */
  popover: {
    bg: string;
    border: string;
    shadow: string;
    radius: string;
  };
  /** Quick-choice toggle chips ("Next 7 days"). */
  availabilityChip: {
    bg: string;
    text: string;
    border: string;
    selectedBg: string;
    selectedText: string;
    selectedBorder: string;
    radius: string;
  };
  calendar: {
    dayRadius: string;
    dayText: string;
    mutedText: string;
    selectedBg: string;
    selectedText: string;
    /** Trip band (packages) between start and end. */
    rangeBg: string;
    rangeText: string;
    /** "Available" dot. */
    dot: string;
    todayRing: string;
  };
  /** Date strip: the row of day (or departure) tiles above the times. */
  dateStrip: {
    bg: string;
    text: string;
    mutedText: string;
    border: string;
    radius: string;
    selectedBg: string;
    selectedText: string;
    selectedBorder: string;
    /** Fade behind the scroll arrows; match the surface the strip sits on. */
    fade: string;
  };
  /** Participant steppers (− / + per group). */
  stepper: {
    bg: string;
    text: string;
    border: string;
    activeBg: string;
    activeText: string;
    divider: string;
  };
  /** Time-slot buttons. */
  slot: {
    bg: string;
    text: string;
    border: string;
    radius: string;
    selectedBg: string;
    selectedText: string;
    selectedBorder: string;
  };
  /** Departure rows and the "Your trip" card. */
  departureCard: {
    bg: string;
    border: string;
    radius: string;
    selectedBg: string;
    selectedBorder: string;
  };
};

/** The AH default ("common") theme: neutral, accessible, brand-agnostic. */
export const defaultTheme: Theme = {
  colors: {
    bg: "#F6F7F9",
    surface: "#FFFFFF",
    surfaceMuted: "#EEF1F4",
    text: "#1B2230",
    textMuted: "#566070",
    heading: "#111827",
    border: "#E2E6EB",
    borderStrong: "#C5CCD5",
    primary: "#1F5FD1",
    primaryHover: "#174BA8",
    onPrimary: "#FFFFFF",
    primarySoft: "#E8EFFC",
    focus: "#1F5FD1",
    success: "#1C7C4A",
    warning: "#9A5A06",
    danger: "#B42318",
    price: "#111827",
    scrim: "rgba(17, 24, 39, 0.55)",
    badgeBg: "#FFFFFF",
    badgeText: "#1B2230",
    onMedia: "#FFFFFF",
  },
  typography: {
    body: { family: "Inter", fallback: "system-ui, -apple-system, 'Segoe UI', sans-serif", googleWeights: [400, 500, 600, 700] },
    heading: { family: "Inter", fallback: "system-ui, -apple-system, 'Segoe UI', sans-serif", googleWeights: [400, 500, 600, 700] },
    headingWeight: "700",
    headingTransform: "none",
    headingTracking: "-0.01em",
    baseSize: "16px",
  },
  shape: {
    control: "8px",
    button: "8px",
    card: "12px",
    badge: "999px",
    image: "0px",
  },
  elevation: {
    card: "0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.08)",
    cardHover: "0 8px 24px rgba(16, 24, 40, 0.12)",
  },
  layout: {
    containerMax: "1280px",
    density: "comfortable",
  },
};

export const defaultComponentTokens: ComponentTokens = {
  button: {
    primaryBg: "var(--ah-color-primary)",
    primaryText: "var(--ah-color-on-primary)",
    primaryBorder: "var(--ah-color-primary)",
    primaryBgHover: "var(--ah-color-primary-hover)",
    primaryTextHover: "var(--ah-color-on-primary)",
    secondaryBg: "var(--ah-color-surface)",
    secondaryText: "var(--ah-color-text)",
    secondaryBorder: "var(--ah-color-border-strong)",
    secondaryBgHover: "var(--ah-color-surface-muted)",
    weight: "600",
    transform: "none",
    tracking: "0",
  },
  header: {
    bg: "var(--ah-color-surface)",
    text: "var(--ah-color-text)",
    border: "var(--ah-color-border)",
  },
  productCard: {
    bg: "var(--ah-color-surface)",
    border: "var(--ah-color-border)",
    titleColor: "var(--ah-color-heading)",
    imageRatio: "4 / 3",
    // Image framed by the card background (set imageInset "0px" + imageRadius "var(--ah-radius-image)" for full-bleed)
    imageInset: "8px",
    // Card radius minus the inset, so inner and outer corners stay parallel (square cards stay square)
    imageRadius: "max(0px, calc(var(--ah-radius-card) - var(--ah-product-card-image-inset)))",
    // Thin inner border + soft top inner shadow: the photo reads as recessed into the card, not placed on it
    imageEdge:
      "inset 0 0 0 1px color-mix(in srgb, var(--ah-color-text) 14%, transparent), inset 0 2px 6px color-mix(in srgb, var(--ah-color-text) 22%, transparent)",
  },
  chip: {
    bg: "var(--ah-color-primary-soft)",
    text: "var(--ah-color-text)",
    border: "transparent",
  },
  pageIntro: {
    bg: "var(--ah-color-surface)",
    tintedBg: "var(--ah-color-primary-soft)",
    // Tints any photo with the tenant's primary colour (so the hero matches the theme), mixed with
    // enough dark that white text keeps AA contrast. Darker towards the bottom where the search sits.
    mediaOverlay:
      "linear-gradient(180deg, color-mix(in srgb, var(--ah-color-primary) 38%, rgb(6 10 18 / 0.42)) 0%, color-mix(in srgb, var(--ah-color-primary) 38%, rgb(6 10 18 / 0.68)) 100%)",
    mediaMinHeight: "24rem",
  },
  listing: {
    columns: "3",
  },
  searchBar: {
    bg: "var(--ah-color-surface)",
    border: "var(--ah-color-border)",
    shadow: "var(--ah-shadow-card-hover)",
    radius: "var(--ah-radius-card)",
  },
  gallery: {
    radius: "var(--ah-radius-card)",
    gap: "0.5rem",
    imageRatio: "4 / 3",
    heroRatio: "16 / 9",
    lightboxBg: "rgb(8 10 14 / 0.95)",
    lightboxText: "#FFFFFF",
  },
  bookingCard: {
    bg: "var(--ah-color-surface)",
    border: "var(--ah-color-border)",
    shadow: "var(--ah-shadow-card)",
    radius: "var(--ah-radius-card)",
  },
  bookingBar: {
    bg: "var(--ah-color-surface)",
    border: "var(--ah-color-border)",
    shadow: "0 -4px 16px rgba(16, 24, 40, 0.08)",
  },
  sectionNav: {
    bg: "var(--ah-color-bg)",
    border: "var(--ah-color-border)",
    text: "var(--ah-color-text-muted)",
    activeText: "var(--ah-color-heading)",
    activeBorder: "var(--ah-color-primary)",
  },
  resultsMap: {
    bg: "var(--ah-color-surface-muted)",
    gridLine: "color-mix(in srgb, var(--ah-color-text) 7%, transparent)",
    border: "var(--ah-color-border)",
    radius: "var(--ah-radius-card)",
    height: "min(72vh, 46rem)",
    miniRatio: "4 / 3",
    pinBg: "var(--ah-color-surface)",
    pinText: "var(--ah-color-text)",
    pinBorder: "var(--ah-color-border-strong)",
    pinActiveBg: "var(--ah-color-primary)",
    pinActiveText: "var(--ah-color-on-primary)",
    pinRadius: "var(--ah-radius-badge)",
  },
  mapPlaceholder: {
    bg: "var(--ah-color-surface-muted)",
    border: "var(--ah-color-border)",
    radius: "var(--ah-radius-card)",
    ratio: "16 / 9",
  },
  productSummary: {
    bg: "var(--ah-color-surface)",
    border: "var(--ah-color-border)",
    radius: "var(--ah-radius-card)",
    shadow: "var(--ah-shadow-card)",
    stickyBg: "var(--ah-color-bg)",
  },
  bookingField: {
    bg: "var(--ah-color-surface)",
    text: "var(--ah-color-text)",
    border: "var(--ah-color-border-strong)",
    radius: "var(--ah-radius-control)",
    promptBorder: "var(--ah-color-primary)",
  },
  popover: {
    bg: "var(--ah-color-surface)",
    border: "var(--ah-color-border)",
    shadow: "var(--ah-shadow-card-hover)",
    radius: "var(--ah-radius-card)",
  },
  availabilityChip: {
    bg: "var(--ah-color-surface)",
    text: "var(--ah-color-text)",
    border: "var(--ah-color-border-strong)",
    selectedBg: "var(--ah-color-primary)",
    selectedText: "var(--ah-color-on-primary)",
    selectedBorder: "var(--ah-color-primary)",
    radius: "var(--ah-radius-button)",
  },
  calendar: {
    dayRadius: "var(--ah-radius-control)",
    dayText: "var(--ah-color-text)",
    mutedText: "var(--ah-color-text-muted)",
    selectedBg: "var(--ah-color-primary)",
    selectedText: "var(--ah-color-on-primary)",
    rangeBg: "var(--ah-color-primary-soft)",
    rangeText: "var(--ah-color-text)",
    dot: "var(--ah-color-success)",
    todayRing: "var(--ah-color-border-strong)",
  },
  dateStrip: {
    bg: "var(--ah-color-surface)",
    text: "var(--ah-color-text)",
    mutedText: "var(--ah-color-text-muted)",
    border: "var(--ah-color-border-strong)",
    radius: "var(--ah-radius-control)",
    selectedBg: "var(--ah-color-primary)",
    selectedText: "var(--ah-color-on-primary)",
    selectedBorder: "var(--ah-color-primary)",
    fade: "var(--ah-color-surface)",
  },
  stepper: {
    bg: "var(--ah-color-surface)",
    text: "var(--ah-color-text-muted)",
    border: "var(--ah-color-border-strong)",
    activeBg: "var(--ah-color-primary)",
    activeText: "var(--ah-color-on-primary)",
    divider: "var(--ah-color-border)",
  },
  slot: {
    bg: "var(--ah-color-surface)",
    text: "var(--ah-color-text)",
    border: "var(--ah-color-border-strong)",
    radius: "var(--ah-radius-control)",
    selectedBg: "var(--ah-color-primary-soft)",
    selectedText: "var(--ah-color-text)",
    selectedBorder: "var(--ah-color-primary)",
  },
  departureCard: {
    bg: "var(--ah-color-surface)",
    border: "var(--ah-color-border)",
    radius: "var(--ah-radius-control)",
    selectedBg: "var(--ah-color-primary-soft)",
    selectedBorder: "var(--ah-color-primary)",
  },
};
