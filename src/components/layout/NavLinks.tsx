"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { label: string; href: string };

/**
 * Header nav links. The current section gets aria-current and a brand-coloured underline.
 * Reading the pathname is request-time data in Next 16, so the header renders
 * <Suspense fallback={<NavLinkList items={…} />}><NavLinks items={…} /></Suspense>.
 */
export function NavLinks({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return <NavLinkList items={items} pathname={pathname} />;
}

/** Same links without knowing the current page (used as the Suspense fallback — identical layout). */
export function NavLinkList({ items, pathname }: { items: Item[]; pathname?: string }) {
  return (
    <ul className="flex h-full items-stretch gap-2">
      {items.map((item) => {
        const path = item.href.split("?")[0];
        const active = !!pathname && (pathname === path || pathname.startsWith(`${path}/`));
        return (
          <li key={item.href} className="flex">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center px-3 font-medium transition-colors hover:text-primary after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-badge after:transition-colors ${
                active ? "text-primary after:bg-primary" : "after:bg-transparent"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
