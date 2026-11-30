import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { TenantSwitcher } from "@/components/layout/TenantSwitcher";
import { ThemeStudio } from "@/components/layout/ThemeStudio";
import { TenantTheme } from "@/components/TenantTheme";
import { livePlacementCss } from "@/components/listing/ProductCard";
import { TenantClientProvider } from "@/i18n/client";
import { createT } from "@/i18n/translate";
import { getTenantConfig, tenantOptions, tenantSlugs } from "@/tenants";

/**
 * SEAM 2 — tenant resolution (see docs/HANDOFF.md).
 * Today the tenant comes from the first path segment (/farout/...).
 * Later this can come from the host name / custom domain instead.
 */
/**
 * Theme, header and footer all depend on the tenant, so this layout can't render before the tenant is known.
 * Entering a tenant from outside (e.g. the demo tenant switcher) may therefore wait here; navigations
 * *within* a tenant share this layout and are still validated as instant (pages read URL data inside <Suspense>).
 */
export const instant = false;

export function generateStaticParams() {
  return tenantSlugs.map((tenant) => ({ tenant }));
}

export async function generateMetadata({ params }: LayoutProps<"/[tenant]">): Promise<Metadata> {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) return {};
  return { title: { default: tenant.name, template: `%s | ${tenant.name}` } };
}

const showDemoTools = process.env.NEXT_PUBLIC_DEMO_TOOLS !== "false";

export default async function TenantLayout({ children, params }: LayoutProps<"/[tenant]">) {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) notFound();
  const t = createT(tenant.dictionary, tenant.locale.locale);

  return (
    <TenantClientProvider dictionary={tenant.dictionary} locale={tenant.locale.locale} currency={tenant.locale.currency}>
      <TenantTheme tenant={tenant} />
      {/* Demo mode: cards render movable items in every position; these rules show only the chosen one */}
      {showDemoTools && <style dangerouslySetInnerHTML={{ __html: livePlacementCss }} />}
      <div
        data-ah-tenant={tenant.slug}
        lang={tenant.locale.lang}
        data-ah-listing-filters={tenant.listingLayout.filters}
        data-ah-card-price={tenant.cardPlacement.price}
        data-ah-card-category={tenant.cardPlacement.category}
        data-ah-card-rating={tenant.cardPlacement.rating}
        className="flex min-h-dvh flex-col bg-bg font-sans text-fg"
      >
        <a href="#main" className="ah-skip-link">
          {t("a11y.skipToContent")}
        </a>
        <Header tenant={tenant} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer tenant={tenant} />
        {showDemoTools && <TenantSwitcher current={tenant.slug} tenants={tenantOptions} />}
        {showDemoTools && (
          // key: start fresh when switching tenant
          <ThemeStudio
            key={tenant.slug}
            tenantSlug={tenant.slug}
            base={{ theme: tenant.theme, components: tenant.componentTokens }}
            basePlacement={tenant.cardPlacement}
            baseFilters={tenant.listingLayout.filters}
            reviews={tenant.features.reviews}
          />
        )}
      </div>
    </TenantClientProvider>
  );
}
