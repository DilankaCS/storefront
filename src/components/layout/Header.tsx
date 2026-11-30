import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon, BasketIcon, TicketIcon } from "@/components/icons";
import { createT } from "@/i18n/translate";
import { tenantHref } from "@/lib/tenant-href";
import type { ResolvedTenant } from "@/tenants/types";
import { MobileMenu } from "./MobileMenu";
import { NavLinkList, NavLinks } from "./NavLinks";

/**
 * Global header: [menu (mobile)] logo · main nav ········ manage booking · basket
 * Colours from --ah-header-* tokens; items from tenant navigation config.
 */
export function Header({ tenant }: { tenant: ResolvedTenant }) {
  const t = createT(tenant.dictionary, tenant.locale.locale);
  const website = tenant.identity.website;
  const navItems = tenant.navigation.header.map((item) => ({
    label: item.labelKey ? t(item.labelKey) : (item.label ?? ""),
    href: tenantHref(tenant.slug, item.href),
  }));
  const manageHref = tenantHref(tenant.slug, "/manage");
  const basketCount = 0; // TODO: wire to basket state when the basket is built

  return (
    <>
      {website && (
        <div className="border-b border-line bg-surface-muted text-sm">
          <div className="ah-container flex h-9 items-center">
            <a href={website.url} className="inline-flex items-center gap-1.5 text-muted hover:text-fg hover:underline">
              <ArrowLeftIcon size={16} />
              {t("nav.backTo", { site: website.label })}
            </a>
          </div>
        </div>
      )}

      <header data-ah="header" className="sticky top-0 z-30 border-b border-header-line bg-header text-header-fg">
        <div className="ah-container flex h-16 items-stretch gap-2">
          <div className="flex items-center gap-1">
            <MobileMenu
              items={navItems}
              manageBooking={{ label: t("nav.manageBooking"), href: manageHref }}
              website={website ? { label: t("nav.backTo", { site: website.label }), href: website.url } : undefined}
            />
            <Link
              href={tenantHref(tenant.slug, "/products")}
              className="font-heading text-xl font-bold tracking-tight"
              data-ah-part="logo"
            >
              {tenant.identity.logoText}
            </Link>
          </div>

          <nav aria-label={t("nav.main")} className="ml-8 hidden md:flex">
            <Suspense fallback={<NavLinkList items={navItems} />}>
              <NavLinks items={navItems} />
            </Suspense>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <Link
              href={manageHref}
              className="hidden items-center gap-2 rounded-control px-3 py-2 font-medium hover:bg-surface-muted md:inline-flex"
            >
              <TicketIcon size={20} />
              {t("nav.manageBooking")}
            </Link>
            {tenant.features.basket && (
              <Link
                href={tenantHref(tenant.slug, "/basket")}
                className="ah-icon-btn relative"
                aria-label={t.plural("nav.basket", basketCount)}
              >
                <BasketIcon size={22} />
                {basketCount > 0 && (
                  <span className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-badge bg-primary px-1 text-xs font-semibold text-on-primary">
                    {basketCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
