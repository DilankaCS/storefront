import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ManageView } from "@/components/manage/ManageView";
import { bookingService } from "@/data/services";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/manage/[ref]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: slug, ref } = await params;
  const tenant = await getTenantConfig(slug);
  if (!tenant) return {};
  return { title: createT(tenant.dictionary, tenant.locale.locale)("manage.view.title", { ref: decodeURIComponent(ref).toUpperCase().slice(0, 20) }) };
}

/** Manage booking: the booking view (docs/ux/manage-booking.md). URL params are read inside <Suspense>. */
export default function ManageBookingPage({ params }: Props) {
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
  const booking = await bookingService.get(tenant.slug, decodeURIComponent(ref).toUpperCase().slice(0, 20));
  if (!booking) notFound();
  return (
    <ManageView
      tenant={tenant.slug}
      brand={tenant.identity.logoText}
      tenantName={tenant.name}
      booking={booking}
      contact={tenant.contact}
      selfService={tenant.features.selfServiceCancellation}
      thumbnail={tenant.basket.thumbnail}
    />
  );
}
