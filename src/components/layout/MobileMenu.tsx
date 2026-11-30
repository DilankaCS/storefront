"use client";

import Link from "next/link";
import { useRef } from "react";
import { MenuIcon, XIcon } from "@/components/icons";
import { useT } from "@/i18n/client";

type LinkItem = { label: string; href: string };

export function MobileMenu({
  items,
  manageBooking,
  website,
}: {
  items: LinkItem[];
  manageBooking: LinkItem;
  website?: LinkItem;
}) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        className="ah-icon-btn -ml-2 md:hidden"
        aria-label={t("nav.menu")}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        <MenuIcon size={24} />
      </button>

      <dialog
        ref={dialogRef}
        className="ah-drawer"
        aria-label={t("nav.menu")}
        onClick={(e) => e.target === dialogRef.current && close()}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-end border-b border-line px-2">
            <button type="button" className="ah-icon-btn" aria-label={t("nav.closeMenu")} onClick={close}>
              <XIcon size={24} />
            </button>
          </div>
          <nav aria-label={t("nav.main")} className="flex-1 overflow-y-auto p-2">
            <ul className="flex flex-col">
              {[...items, manageBooking].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className="flex min-h-12 items-center rounded-control px-3 text-lg font-medium hover:bg-surface-muted"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {website && (
            <div className="border-t border-line p-4">
              <a href={website.href} className="text-muted hover:text-fg hover:underline">
                {website.label}
              </a>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
