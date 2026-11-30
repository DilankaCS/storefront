"use client";

import { useState } from "react";
import { ShareIcon } from "@/components/icons";
import { useT } from "@/i18n/client";

/** Native share sheet where available (mobile), otherwise copies the link. */
export function ShareButton({ title }: { title: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href.split("#")[0];
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* user dismissed the share sheet */
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <>
      <button type="button" data-ah-part="share" onClick={share} className="ah-btn ah-btn-secondary min-h-11 px-4">
        <ShareIcon size={18} />
        {t("detail.share")}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? t("detail.share.copied") : ""}
      </span>
      {copied && (
        <span aria-hidden="true" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-control bg-heading px-4 py-2 text-sm text-surface shadow-card-hover lg:bottom-8">
          {t("detail.share.copied")}
        </span>
      )}
    </>
  );
}
