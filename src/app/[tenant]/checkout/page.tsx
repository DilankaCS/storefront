import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailsView } from "@/components/checkout/DetailsView";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/checkout">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) return {};
  return { title: createT(tenant.dictionary, tenant.locale.locale)("checkout.details.title") };
}

/** Checkout step 1, "Your details" (docs/ux/checkout.md). URL params are read inside <Suspense>. */
export default function CheckoutPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="ah-container h-64 py-16" aria-busy="true" />}>
      <Checkout params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Checkout({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ tenant: slug }, query] = await Promise.all([params, searchParams]);
  const tenant = await getTenantConfig(slug);
  if (!tenant) notFound();
  return (
    <DetailsView
      tenant={tenant.slug}
      steps={tenant.bookingFlow.steps}
      defaultCountry={tenant.locale.country}
      needsDetails={query.needs === "details"}
    />
  );
}
