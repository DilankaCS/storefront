import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductCard } from "@/components/listing/ProductCard";
import { productService } from "@/data/services";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

/**
 * DEMO TOOL: compares product card image styles side by side for the current tenant.
 * Hidden when NEXT_PUBLIC_DEMO_TOOLS=false. Delete once the card style is decided.
 */
type Props = PageProps<"/[tenant]/samples/card">;

// Token overrides per variant (same tokens a tenant would set in config)
const variants: { key: "fullBleed" | "framed"; vars: Record<string, string> }[] = [
  {
    key: "fullBleed",
    vars: { "--ah-product-card-image-inset": "0px", "--ah-product-card-image-radius": "var(--ah-radius-image)" },
  },
  {
    key: "framed",
    vars: {
      "--ah-product-card-image-inset": "8px",
      "--ah-product-card-image-radius": "max(0px, calc(var(--ah-radius-card) - 8px))",
    },
  },
];

export default function CardSamplePage({ params }: Props) {
  if (process.env.NEXT_PUBLIC_DEMO_TOOLS === "false") notFound();
  return (
    <Suspense fallback={<div className="ah-container h-64 py-16" aria-busy="true" />}>
      <CardSample params={params} />
    </Suspense>
  );
}

async function CardSample({ params }: Pick<Props, "params">) {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) notFound();
  const t = createT(tenant.dictionary, tenant.locale.locale);

  const [result, categories] = await Promise.all([
    productService.search({
      tenant: tenant.slug,
      type: "activity",
      categoryIds: [],
      durations: [],
      sort: tenant.catalog.sortOptions[0] ?? "recommended",
      page: 1,
      pageSize: 3,
    }),
    productService.getCategories(tenant.slug),
  ]);
  const labels = new Map(categories.map((c) => [c.id, c.label]));

  return (
    <div className="ah-container py-10">
      <h1 className="text-3xl">{t("demo.cardSample.title")}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t("demo.cardSample.intro")}</p>

      {variants.map((variant) => (
        <section key={variant.key} className="mt-10" style={variant.vars as CSSProperties}>
          <h2 className="mb-4 text-xl">{t(`demo.cardSample.${variant.key}`)}</h2>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {result.items.map((product, i) => (
              <ProductCard
                key={product.id}
                product={product}
                tenant={tenant}
                categoryLabel={labels.get(product.categoryIds[0] ?? "")}
                t={t}
                priority={i === 0}
              />
            ))}
          </div>
        </section>
      ))}

    </div>
  );
}
