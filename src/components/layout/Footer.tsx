import Link from "next/link";
import { createT } from "@/i18n/translate";
import { isExternal, tenantHref } from "@/lib/tenant-href";
import type { ResolvedTenant } from "@/tenants/types";

export function Footer({ tenant }: { tenant: ResolvedTenant }) {
  const t = createT(tenant.dictionary, tenant.locale.locale);

  return (
    <footer data-ah="footer" className="mt-16 border-t border-line bg-surface">
      <div className="ah-container flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-heading text-lg font-bold">{tenant.identity.logoText}</p>
          <p className="mt-1 text-sm text-muted">{t("footer.poweredBy")}</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {tenant.navigation.footer.map((item) => {
            const href = tenantHref(tenant.slug, item.href);
            const label = item.labelKey ? t(item.labelKey) : item.label;
            return (
              <li key={`${item.href}-${label}`}>
                {isExternal(href) || href.startsWith("#") ? (
                  <a href={href} className="text-muted hover:text-fg hover:underline">
                    {label}
                  </a>
                ) : (
                  <Link href={href} className="text-muted hover:text-fg hover:underline">
                    {label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </footer>
  );
}
