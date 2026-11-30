import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingSkeleton } from "@/components/listing/ListingSkeleton";
import { ListingView } from "@/components/listing/ListingView";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/products">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) return {};
  const t = createT(tenant.dictionary, tenant.locale.locale);
  return { title: t("listing.title"), description: t("listing.subtitle") };
}

/**
 * URL data (params, searchParams) is only read inside <Suspense>, so navigation shows a skeleton instantly:
 * outer boundary = neutral skeleton until the tenant is known; inner = branded skeleton until results arrive.
 */
export default function ProductsPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <Listing params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Listing({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) notFound();
  const t = createT(tenant.dictionary, tenant.locale.locale);
  return (
    <Suspense
      fallback={<ListingSkeleton intro={tenant.pageIntro} title={t("listing.title")} subtitle={t("listing.subtitle")} />}
    >
      <ListingView tenant={tenant} searchParams={searchParams} />
    </Suspense>
  );
}
