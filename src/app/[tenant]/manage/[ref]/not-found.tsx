"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useT } from "@/i18n/client";

/** Unknown booking reference (mistyped, or an old link): kind, in the tenant's shell, with a way back. */
export default function BookingNotFound() {
  const t = useT();
  const { tenant } = useParams<{ tenant: string }>();
  return (
    <div data-ah="manage-not-found" className="ah-container py-16">
      <div className="mx-auto max-w-lg text-center">
        <h1 className="text-3xl">{t("manage.notFound.title")}</h1>
        <p className="mt-3 text-muted">{t("manage.notFound.body")}</p>
        <Link href={`/${tenant}/manage`} className="ah-btn ah-btn-primary mt-8">
          {t("manage.notFound.cta")}
        </Link>
      </div>
    </div>
  );
}
