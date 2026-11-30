import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ComingSoon } from "@/components/ComingSoon";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/manage">;

/** URL params are read inside <Suspense> so navigation stays instant. */
export default function ManageBookingPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="ah-container h-64 py-16" aria-busy="true" />}>
      <ManageBooking params={params} />
    </Suspense>
  );
}

async function ManageBooking({ params }: Pick<Props, "params">) {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) notFound();
  const t = createT(tenant.dictionary, tenant.locale.locale);
  return <ComingSoon tenant={tenant} title={t("nav.manageBooking")} />;
}
