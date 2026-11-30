import Image from "next/image";
import type { ReactNode } from "react";
import type { ResolvedTenant } from "@/tenants/types";

/**
 * Page intro / hero. Tenant chooses (`components.pageIntro.variants`):
 * - layout "media":  brand photo, tinted with the theme's primary colour (needs identity.heroImage)
 *          "plain":  surface background
 *          "tinted": soft brand-colour band
 * - align  "center" (default) or "start"
 * Structure and order (title → subtitle → search → quick picks) are the same for every tenant.
 */
export function PageIntro({
  intro,
  title,
  subtitle,
  children,
}: {
  intro: ResolvedTenant["pageIntro"];
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  const media = intro.layout === "media" && intro.image ? intro.image : null;
  const centered = intro.align === "center";
  // Inline colour (not a utility class) so text on photos can never fall back to the dark heading colour.
  const onMedia = media ? { color: "var(--ah-color-on-media)" } : undefined;

  return (
    <section
      data-ah="page-intro"
      data-ah-variant={`${intro.layout} ${intro.align}`}
      className="relative isolate overflow-hidden border-b border-line"
      style={{ background: intro.layout === "tinted" ? "var(--ah-page-intro-tinted-bg)" : "var(--ah-page-intro-bg)" }}
    >
      {media && (
        <>
          <Image src={media.src} alt={media.alt} fill priority unoptimized sizes="100vw" className="-z-20 object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: "var(--ah-page-intro-media-overlay)" }} />
        </>
      )}

      <div
        className={`ah-container flex flex-col justify-center py-12 md:py-16 ${centered ? "items-center text-center" : ""}`}
        style={media ? { minHeight: "var(--ah-page-intro-media-min-height)" } : undefined}
      >
        <h1 className="max-w-3xl text-3xl md:text-5xl" style={onMedia}>
          {title}
        </h1>
        <p className={`mt-3 max-w-2xl md:text-lg ${media ? "" : "text-muted"}`} style={onMedia}>
          {subtitle}
        </p>
        {children && <div className="mt-8 w-full max-w-3xl text-left">{children}</div>}
      </div>
    </section>
  );
}
