import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BasketSkeleton, BasketView, type PendingAdd } from "@/components/basket/BasketView";
import { createT } from "@/i18n/translate";
import { getTenantConfig } from "@/tenants";

type Props = PageProps<"/[tenant]/basket">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tenant = await getTenantConfig((await params).tenant);
  if (!tenant) return {};
  return { title: createT(tenant.dictionary, tenant.locale.locale)("basket.title") };
}

/** Basket (docs/ux/basket.md). URL params are read inside <Suspense> so navigation stays instant. */
export default function BasketPage({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="ah-container py-6 lg:py-10">
          <BasketSkeleton label="" />
        </div>
      }
    >
      <Basket params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const firstString = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * From the booking widget: ?product=&option=&n_<group>=&q_<question>= (+ &edit=<line> when editing).
 * Anything incomplete is ignored; the basket service validates the rest.
 */
function readPendingAdd(query: Record<string, string | string[] | undefined>): PendingAdd | null {
  const slug = firstString(query.product);
  const optionId = firstString(query.option);
  if (!slug || !optionId) return null;
  const counts: Record<string, number> = {};
  const answers: Record<string, string> = {};
  for (const [key, raw] of Object.entries(query)) {
    const value = firstString(raw);
    if (!value) continue;
    if (key.startsWith("n_")) {
      const n = Number.parseInt(value, 10);
      if (Number.isFinite(n) && n >= 0) counts[key.slice(2)] = n;
    } else if (key.startsWith("q_")) answers[key.slice(2)] = value;
  }
  return { request: { slug, optionId, counts, answers }, edit: firstString(query.edit) };
}

async function Basket({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ tenant: slug }, query] = await Promise.all([params, searchParams]);
  const tenant = await getTenantConfig(slug);
  if (!tenant || !tenant.features.basket) notFound();

  return (
    <BasketView
      // key: a new add (new URL) starts fresh
      key={JSON.stringify(query)}
      tenant={tenant.slug}
      config={tenant.basket}
      promoCodes={tenant.features.promoCodes}
      pendingAdd={readPendingAdd(query)}
      website={tenant.identity.website}
      steps={tenant.bookingFlow.steps}
    />
  );
}
