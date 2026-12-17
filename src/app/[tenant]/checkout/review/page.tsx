import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewView } from "@/components/checkout/ReviewView";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/checkout/review">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) return {};
  return { title: createT(tenant.dictionary, tenant.locale.locale)("checkout.review.title") };
}

/** Checkout step 2, "Review & pay" (docs/ux/checkout.md). URL params are read inside <Suspense>. */
export default function ReviewPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="ah-container h-64 py-16" aria-busy="true" />}>
      <Review params={params} />
    </Suspense>
  );
}

async function Review({ params }: Pick<Props, "params">) {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) notFound();
  return (
    <ReviewView
      tenant={tenant.slug}
      tenantName={tenant.name}
      steps={tenant.bookingFlow.steps}
      marketingConsent={tenant.features.marketingConsent}
      thumbnail={tenant.basket.thumbnail}
    />
  );
}
