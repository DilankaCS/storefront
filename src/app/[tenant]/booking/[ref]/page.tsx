import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmationView } from "@/components/checkout/ConfirmationView";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/booking/[ref]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) return {};
  return { title: createT(tenant.dictionary, tenant.locale.locale)("steps.confirmation") };
}

/** Booking confirmation (docs/ux/confirmation.md). URL params are read inside <Suspense>. */
export default function BookingPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="ah-container h-64 py-16" aria-busy="true" />}>
      <Booking params={params} />
    </Suspense>
  );
}

async function Booking({ params }: Pick<Props, "params">) {
  const { tenant: slug, ref } = await params;
  const tenant = await getTenantConfig(slug);
  if (!tenant) notFound();
  // References are short codes; anything else is cut and shown as plain text.
  const reference = decodeURIComponent(ref).slice(0, 40);
  return <ConfirmationView tenant={tenant.slug} brand={tenant.identity.logoText} reference={reference} steps={tenant.bookingFlow.steps}
      thumbnail={tenant.basket.thumbnail} />;
}
