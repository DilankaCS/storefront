import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/detail/DetailSkeleton";
import { ProductDetailView } from "@/components/detail/ProductDetailView";
import { productService } from "@/data/services";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/products/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: tenantSlug, slug } = await params;
  const tenant = await getTenantConfig(tenantSlug);
  if (!tenant) return {};
  const product = await productService.getBySlug(tenant.slug, slug);
  return product ? { title: product.title, description: product.shortDescription } : {};
}

/** Product detail (docs/ux/product-detail.md). URL data is read inside <Suspense> so navigation shows the skeleton instantly. */
export default function ProductDetailPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const firstString = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Detail({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { tenant: tenantSlug, slug } = await params;
  const tenant = await getTenantConfig(tenantSlug);
  if (!tenant) notFound();

  const [product, related, categories, query] = await Promise.all([
    productService.getDetail(tenant.slug, slug),
    productService.getRelated(tenant.slug, slug, tenant.productDetail.relatedCount),
    productService.getCategories(tenant.slug),
    searchParams,
  ]);
  if (!product) notFound();

  const t = createT(tenant.dictionary, tenant.locale.locale);
  // Prefill for the booking widget (next round). Unknown params are ignored.
  const prefill = { from: firstString(query.from), to: firstString(query.to), guests: firstString(query.guests) };

  return <ProductDetailView product={product} tenant={tenant} t={t} related={related} categories={categories} prefill={prefill} />;
}
