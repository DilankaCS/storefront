import { redirect } from "next/navigation";

/** The tenant home page is planned (P1). Until then the listing is the landing page. */
export default async function TenantHome({ params }: PageProps<"/[tenant]">) {
  redirect(`/${(await params).tenant}/products`);
}
