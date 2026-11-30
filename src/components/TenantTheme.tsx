import { cssVarsToRule, googleFontsHref, themeToCssVars } from "@/theme/compile";
import type { ResolvedTenant } from "@/tenants/types";

/**
 * SEAM 4 — theme injection (see docs/HANDOFF.md).
 * Compiles the tenant's theme into CSS variables on the server, so the first paint is
 * already branded (no flash). Values come only from validated tenant config.
 */
export function TenantTheme({ tenant }: { tenant: ResolvedTenant }) {
  const css = cssVarsToRule(
    `[data-ah-tenant="${tenant.slug}"]`,
    themeToCssVars(tenant.theme, tenant.componentTokens),
  );
  const fontsHref = googleFontsHref(tenant.theme);

  return (
    <>
      {fontsHref && (
        <>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
          <link rel="stylesheet" href={fontsHref} precedence="default" />
        </>
      )}
      <style dangerouslySetInnerHTML={{ __html: css }} />
    </>
  );
}
