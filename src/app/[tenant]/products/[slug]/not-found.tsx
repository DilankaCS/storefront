"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useT } from "@/i18n/client";

/** Unknown product slug, or a product this tenant doesn't sell. */
export default function ProductNotFound() {
  const t = useT();
  const { tenant } = useParams<{ tenant: string }>();
  return (
    <div className="ah-container py-16">
      <div className="mx-auto max-w-lg text-center">
        <h1 className="text-3xl">{t("detail.notFound.title")}</h1>
        <p className="mt-3 text-muted">{t("detail.notFound.body")}</p>
        <Link href={`/${tenant}/products`} className="ah-btn ah-btn-primary mt-8">
          {t("detail.notFound.cta")}
        </Link>
      </div>
    </div>
  );
}
