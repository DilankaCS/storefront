import type { DictKey, Dictionary } from "./en";

export type Vars = Record<string, string | number>;

/** Keys that have plural forms, without the `.one` / `.other` suffix. */
export type PluralKey = DictKey extends infer K ? (K extends `${infer Base}.other` ? Base : never) : never;

export type T = {
  (key: DictKey, vars?: Vars): string;
  plural: (key: PluralKey, count: number, vars?: Vars) => string;
};

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export function createT(dict: Dictionary, locale: string): T {
  const rules = new Intl.PluralRules(locale);
  const t = ((key: DictKey, vars?: Vars) => interpolate(dict[key] ?? key, vars)) as T;
  t.plural = (key, count, vars) => {
    const candidate = `${key}.${rules.select(count)}` as DictKey;
    const resolved = (candidate in dict ? candidate : `${key}.other`) as DictKey;
    return interpolate(dict[resolved], { count, ...vars });
  };
  return t;
}
