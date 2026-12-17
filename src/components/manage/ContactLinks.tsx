"use client";

import { useT } from "@/i18n/client";

/** The tenant's contact details as links (Manage booking help texts). Renders nothing if the tenant has none. */
export function ContactLinks({ contact, className = "" }: { contact: { email?: string; phone?: string }; className?: string }) {
  const t = useT();
  if (!contact.email && !contact.phone) return null;
  return (
    <p data-ah-part="contact" className={`flex flex-wrap gap-x-5 gap-y-1 ${className}`}>
      {contact.email && (
        <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2 pointer-fine:min-h-8">
          {t("manage.contact.email", { email: contact.email })}
        </a>
      )}
      {contact.phone && (
        <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-2 pointer-fine:min-h-8">
          {t("manage.contact.phone", { phone: contact.phone })}
        </a>
      )}
    </p>
  );
}
