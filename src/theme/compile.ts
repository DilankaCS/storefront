import type { ComponentTokens, FontDef, Theme } from "./theme";

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
const fontStack = (f: FontDef) => `"${f.family}", ${f.fallback}`;

const densityScale: Record<Theme["layout"]["density"], string> = {
  compact: "0.85",
  comfortable: "1",
  spacious: "1.2",
};

/** Turns a resolved theme into a flat map of `--ah-*` CSS custom properties. */
export function themeToCssVars(theme: Theme, components: ComponentTokens): Record<string, string> {
  const vars: Record<string, string> = {};

  for (const [key, value] of Object.entries(theme.colors)) vars[`--ah-color-${kebab(key)}`] = value;

  vars["--ah-font-body"] = fontStack(theme.typography.body);
  vars["--ah-font-heading"] = fontStack(theme.typography.heading);
  vars["--ah-heading-weight"] = theme.typography.headingWeight;
  vars["--ah-heading-transform"] = theme.typography.headingTransform;
  vars["--ah-heading-tracking"] = theme.typography.headingTracking;
  vars["--ah-font-size-base"] = theme.typography.baseSize;

  for (const [key, value] of Object.entries(theme.shape)) vars[`--ah-radius-${kebab(key)}`] = value;

  vars["--ah-shadow-card"] = theme.elevation.card;
  vars["--ah-shadow-card-hover"] = theme.elevation.cardHover;
  vars["--ah-container-max"] = theme.layout.containerMax;
  vars["--ah-density"] = densityScale[theme.layout.density];

  for (const [component, tokens] of Object.entries(components)) {
    for (const [key, value] of Object.entries(tokens as Record<string, string>)) {
      vars[`--ah-${kebab(component)}-${kebab(key)}`] = value;
    }
  }
  return vars;
}

export function cssVarsToRule(selector: string, vars: Record<string, string>): string {
  const body = Object.entries(vars)
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  return `${selector}{${body}}`;
}

/** Builds one Google Fonts stylesheet URL for the theme's fonts, or null if none are Google fonts. */
export function googleFontsHref(theme: Theme): string | null {
  const byFamily = new Map<string, Set<number>>();
  for (const font of [theme.typography.body, theme.typography.heading]) {
    if (!font.googleWeights?.length) continue;
    const weights = byFamily.get(font.family) ?? new Set<number>();
    font.googleWeights.forEach((w) => weights.add(w));
    byFamily.set(font.family, weights);
  }
  if (byFamily.size === 0) return null;
  const families = [...byFamily.entries()].map(([family, weights]) => {
    const name = encodeURIComponent(family).replace(/%20/g, "+");
    const list = [...weights].sort((a, b) => a - b).join(";");
    return `family=${name}:wght@${list}`;
  });
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}
