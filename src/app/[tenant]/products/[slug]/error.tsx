"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { AlertIcon } from "@/components/icons";
import { useT } from "@/i18n/client";

/** Shown if loading the product fails. Header and footer stay; the user can retry or go back to the listing. */
export default function ProductDetailError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  const { tenant } = useParams<{ tenant: string }>();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="ah-container py-16">
      <div role="alert" className="mx-auto max-w-lg rounded-card border border-line bg-surface p-8 text-center">
        <AlertIcon size={40} className="mx-auto text-danger" />
        <h1 className="mt-4 text-2xl">{t("detail.error.title")}</h1>
        <p className="mt-2 text-muted">{t("detail.error.body")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" className="ah-btn ah-btn-primary" onClick={() => retry()}>
            {t("error.retry")}
          </button>
          <Link href={`/${tenant}/products`} className="ah-btn ah-btn-secondary">
            {t("detail.back")}
          </Link>
        </div>
      </div>
    </div>
  );
}
