import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AdventureHub Storefront",
  description: "Multi-tenant booking storefront powered by AdventureHub.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: browser extensions (e.g. Google Analytics Opt-out) add attributes to <html>
    // before React loads. This only ignores attribute differences on this one element, not the page.
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
