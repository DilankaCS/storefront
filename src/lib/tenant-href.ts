/** Resolves a config href: absolute URLs and "#" pass through, paths are prefixed with the tenant. */
export function tenantHref(slug: string, href: string): string {
  if (/^https?:\/\//.test(href) || href.startsWith("#")) return href;
  return `/${slug}${href.startsWith("/") ? href : `/${href}`}`;
}

export const isExternal = (href: string) => /^https?:\/\//.test(href);
