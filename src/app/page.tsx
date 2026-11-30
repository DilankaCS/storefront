import { redirect } from "next/navigation";

/** No tenant in the URL — send demo visitors to our own tenant. */
export default function RootPage() {
  redirect("/booknordics/products");
}
