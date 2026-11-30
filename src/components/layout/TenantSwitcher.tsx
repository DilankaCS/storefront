"use client";

import { useRouter } from "next/navigation";
import { useT } from "@/i18n/client";

/** Demo-only tool to show the same Storefront under different tenants. Hidden when NEXT_PUBLIC_DEMO_TOOLS=false. */
export function TenantSwitcher({ current, tenants }: { current: string; tenants: { slug: string; name: string }[] }) {
  const router = useRouter();
  const t = useT();

  return (
    <div data-ah-demo-float className="fixed bottom-4 left-4 z-40 rounded-control border border-line bg-surface px-3 py-2 text-sm shadow-card-hover">
      <label className="flex items-center gap-2">
        <span className="font-medium text-muted">{t("demo.tenant")}</span>
        <select
          className="ah-select min-h-9 text-sm"
          value={current}
          onChange={(e) => router.push(`/${e.target.value}/products`)}
        >
          {tenants.map((tenant) => (
            <option key={tenant.slug} value={tenant.slug}>
              {tenant.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
