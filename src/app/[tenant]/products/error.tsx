"use client";

import { useEffect } from "react";
import { AlertIcon } from "@/components/icons";
import { useT } from "@/i18n/client";

/** Shown if loading products fails. The URL (search + filters) is kept, so "Try again" restores the same view. */
export default function ProductsError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="ah-container py-16">
      <div role="alert" className="mx-auto max-w-lg rounded-card border border-line bg-surface p-8 text-center">
        <AlertIcon size={40} className="mx-auto text-danger" />
        <h1 className="mt-4 text-2xl">{t("error.title")}</h1>
        <p className="mt-2 text-muted">{t("error.body")}</p>
        <button type="button" className="ah-btn ah-btn-primary mt-6" onClick={() => retry()}>
          {t("error.retry")}
        </button>
      </div>
    </div>
  );
}
