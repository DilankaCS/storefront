import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingsList } from "@/components/manage/BookingsList";
import { bookingService } from "@/data/services";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/manage">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) return {};
  return { title: createT(tenant.dictionary, tenant.locale.locale)("manage.list.title") };
}

/** Manage booking: My bookings, every booking with its actions (UI only, mock data). */
export default function ManagePage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="ah-container py-6 lg:py-10" aria-busy="true">
          <div className="mx-auto grid max-w-2xl gap-4">
            <div className="h-10 w-48 rounded-card bg-surface-muted" />
            <div className="h-40 rounded-card bg-surface-muted" />
            <div className="h-40 rounded-card bg-surface-muted" />
          </div>
        </div>
      }
    >
      <Bookings params={params} />
    </Suspense>
  );
}

async function Bookings({ params }: Pick<Props, "params">) {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) notFound();
  const bookings = await bookingService.list(tenant.slug);
  return (
    <BookingsList
      tenant={tenant.slug}
      tenantName={tenant.name}
      bookings={bookings}
      selfService={tenant.features.selfServiceCancellation}
      thumbnail={tenant.basket.thumbnail}
    />
  );
}
