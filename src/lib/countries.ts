/**
 * Phone country codes for checkout (docs/ux/checkout.md). A short static list, no library: country names come
 * from the browser in the tenant's language (Intl.DisplayNames). Add rows as tenants need them (KNOWN_GAPS).
 */
export const DIAL_CODES: Record<string, string> = {
  AE: "971", AT: "43", AU: "61", BE: "32", BR: "55", CA: "1", CH: "41", CN: "86", CZ: "420", DE: "49",
  DK: "45", EE: "372", ES: "34", FI: "358", FR: "33", GB: "44", IE: "353", IN: "91", IS: "354", IT: "39",
  JP: "81", LT: "370", LV: "371", MX: "52", NL: "31", NO: "47", NZ: "64", PL: "48", PT: "351", SE: "46",
  SG: "65", US: "1", ZA: "27",
};

export type CountryOption = { code: string; dial: string; name: string };

/** All countries, sorted by name in the given locale. */
export function countryOptions(locale: string): CountryOption[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    names = null;
  }
  return Object.entries(DIAL_CODES)
    .map(([code, dial]) => ({ code, dial, name: names?.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

/** A valid default country: the tenant's if it's in the list, else the first one we know. */
export const safeCountry = (code: string) => (DIAL_CODES[code] ? code : "GB");

/**
 * Lenient phone reading: spaces, dashes, dots and brackets are fine. A number pasted with "+47…" or "0047…"
 * sets the country from its code (longest match; +1 keeps the current country if it's already +1).
 */
export function splitInternational(raw: string, current: string): { country: string; number: string } | null {
  const compact = raw.trim().replace(/[\s().-]/g, "");
  const m = /^(?:\+|00)(\d+)$/.exec(compact);
  if (!m) return null;
  const digits = m[1];
  for (let len = 3; len >= 1; len--) {
    const dial = digits.slice(0, len);
    const matches = Object.keys(DIAL_CODES).filter((c) => DIAL_CODES[c] === dial);
    if (matches.length) {
      const country = matches.includes(current) ? current : matches[0];
      // Drop the "+" / "00" and the code's digits, but keep the traveller's own spacing ("70 123 45 67").
      let rest = raw.trim().replace(/^(\+|00)/, "");
      for (let n = 0; n < len; ) {
        if (/\d/.test(rest[0])) n++;
        rest = rest.slice(1);
      }
      return { country, number: rest.replace(/^[\s().-]+/, "") };
    }
  }
  return null;
}

/** 6–15 digits once spaces and punctuation are removed (no country-specific rules in the demo). */
export const isPhoneNumber = (raw: string) => {
  const digits = raw.replace(/[\s().-]/g, "");
  return /^\d{6,15}$/.test(digits);
};
