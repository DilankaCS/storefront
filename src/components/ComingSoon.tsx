import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { createT } from "@/i18n/translate";
import type { ResolvedTenant } from "@/tenants/types";

/** Placeholder for pages that are planned but not built yet, so demo links never dead-end. */
export function ComingSoon({ tenant, title }: { tenant: ResolvedTenant; title: string }) {
  const t = createT(tenant.dictionary, tenant.locale.locale);
  return (
    <div className="ah-container py-16">
      <p className="text-sm font-semibold uppercase tracking-wide text-muted">{t("placeholder.title")}</p>
      <h1 className="mt-2 text-3xl">{title}</h1>
      <p className="mt-3 max-w-xl text-muted">{t("placeholder.body")}</p>
      <Link href={`/${tenant.slug}/products`} className="ah-btn ah-btn-secondary mt-8">
        <ArrowLeftIcon size={18} />
        {t("placeholder.back")}
      </Link>
    </div>
  );
}
