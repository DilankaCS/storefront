"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, TicketIcon, XIcon } from "@/components/icons";
import { useT } from "@/i18n/client";
import type { GalleryLayout } from "@/tenants/types";

type Photo = { src: string; alt: string };

/**
 * Product gallery (UX spec product-detail §5).
 * - Mobile/tablet: swipeable strip with a counter and prev/next buttons (swipe is never the only way).
 * - Desktop: `mosaic` (1 large + 4 small, needs 5+ photos, else falls back to single-hero) or `single-hero` (+ thumbnails).
 * - Any photo opens a full-screen lightbox (native <dialog>: focus trap, Esc, focus returns to the opener).
 * Look: --ah-gallery-* tokens.
 */
export function Gallery({ photos, layout }: { photos: Photo[]; layout: GalleryLayout }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const total = photos.length;

  if (total === 0) {
    return (
      <div
        data-ah="gallery"
        data-ah-part="empty"
        className="flex items-center justify-center bg-surface-muted text-muted"
        style={{ aspectRatio: "var(--ah-gallery-image-ratio)", borderRadius: "var(--ah-gallery-radius)" }}
      >
        <TicketIcon size={40} />
      </div>
    );
  }

  const variant = layout === "mosaic" && total >= 5 ? "mosaic" : "single-hero";

  return (
    <div data-ah="gallery" data-ah-variant={variant} aria-label={t("detail.gallery")} role="region">
      <MobileStrip photos={photos} onOpen={setOpen} />
      <div className="hidden lg:block">
        {variant === "mosaic" ? <Mosaic photos={photos} onOpen={setOpen} /> : <SingleHero photos={photos} onOpen={setOpen} />}
      </div>
      {open !== null && <Lightbox photos={photos} start={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

const imageBox = { borderRadius: "var(--ah-gallery-radius)" } as const;

function PhotoButton({
  photo,
  index,
  total,
  onOpen,
  className = "",
  style,
  sizes,
  priority = false,
  children,
}: {
  photo: Photo;
  index: number;
  total: number;
  onOpen: (i: number) => void;
  className?: string;
  style?: React.CSSProperties;
  sizes: string;
  priority?: boolean;
  children?: React.ReactNode;
}) {
  const t = useT();
  return (
    <button
      type="button"
      data-ah-part="photo"
      onClick={() => onOpen(index)}
      aria-label={t("detail.gallery.viewPhoto", { current: index + 1, total })}
      className={`relative block overflow-hidden bg-surface-muted ${className}`}
      style={style}
    >
      <Image src={photo.src} alt={photo.alt} fill unoptimized priority={priority} sizes={sizes} className="object-cover" />
      {children}
    </button>
  );
}

function MobileStrip({ photos, onOpen }: { photos: Photo[]; onOpen: (i: number) => void }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const total = photos.length;

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const next = Math.max(0, Math.min(total - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div data-ah-part="strip" className="relative -mx-4 lg:hidden md:mx-0">
      <div
        ref={ref}
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:overflow-hidden md:rounded-[var(--ah-gallery-radius)]"
      >
        {photos.map((photo, i) => (
          <PhotoButton
            key={photo.src}
            photo={photo}
            index={i}
            total={total}
            onOpen={onOpen}
            priority={i === 0}
            sizes="100vw"
            className="w-full shrink-0 snap-center"
            style={{ aspectRatio: "var(--ah-gallery-image-ratio)" }}
          />
        ))}
      </div>
      {total > 1 && (
        <>
          <p aria-hidden="true" data-ah-part="counter" className="absolute bottom-3 right-3 rounded-badge bg-scrim px-2.5 py-1 text-xs font-semibold text-on-media">
            {t("detail.gallery.counter", { current: current + 1, total })}
          </p>
          <button type="button" onClick={() => go(current - 1)} disabled={current === 0} aria-label={t("detail.gallery.prev")} className="ah-icon-btn absolute left-2 top-1/2 -translate-y-1/2 bg-surface/90 text-fg shadow-card disabled:opacity-0">
            <ChevronLeftIcon />
          </button>
          <button type="button" onClick={() => go(current + 1)} disabled={current === total - 1} aria-label={t("detail.gallery.next")} className="ah-icon-btn absolute right-2 top-1/2 -translate-y-1/2 bg-surface/90 text-fg shadow-card disabled:opacity-0">
            <ChevronRightIcon />
          </button>
        </>
      )}
    </div>
  );
}

function ShowAll({ total, onOpen }: { total: number; onOpen: (i: number) => void }) {
  const t = useT();
  return (
    <button type="button" onClick={() => onOpen(0)} data-ah-part="show-all" className="ah-btn ah-btn-secondary absolute bottom-3 right-3 min-h-10 shadow-card">
      {t("detail.gallery.showAll", { count: total })}
    </button>
  );
}

function Mosaic({ photos, onOpen }: { photos: Photo[]; onOpen: (i: number) => void }) {
  const total = photos.length;
  return (
    <div className="relative grid aspect-[2/1] grid-cols-4 grid-rows-2" style={{ gap: "var(--ah-gallery-gap)" }}>
      {photos.slice(0, 5).map((photo, i) => (
        <PhotoButton
          key={photo.src}
          photo={photo}
          index={i}
          total={total}
          onOpen={onOpen}
          priority={i === 0}
          sizes={i === 0 ? "40vw" : "20vw"}
          className={i === 0 ? "col-span-2 row-span-2" : ""}
          style={imageBox}
        />
      ))}
      <ShowAll total={total} onOpen={onOpen} />
    </div>
  );
}

function SingleHero({ photos, onOpen }: { photos: Photo[]; onOpen: (i: number) => void }) {
  const total = photos.length;
  const thumbs = photos.slice(1, 6);
  return (
    <div className="flex flex-col" style={{ gap: "var(--ah-gallery-gap)" }}>
      <div className="relative">
        <PhotoButton photo={photos[0]} index={0} total={total} onOpen={onOpen} priority sizes="60vw" className="w-full" style={{ ...imageBox, aspectRatio: "var(--ah-gallery-hero-ratio)" }} />
        {total > 1 && <ShowAll total={total} onOpen={onOpen} />}
      </div>
      {thumbs.length > 0 && (
        <div className="grid grid-cols-5" style={{ gap: "var(--ah-gallery-gap)" }}>
          {thumbs.map((photo, i) => (
            <PhotoButton key={photo.src} photo={photo} index={i + 1} total={total} onOpen={onOpen} sizes="12vw" className="aspect-[4/3]" style={imageBox}>
              {i === thumbs.length - 1 && total > 6 && (
                <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-scrim text-lg font-semibold text-on-media">
                  +{total - 6}
                </span>
              )}
            </PhotoButton>
          ))}
        </div>
      )}
    </div>
  );
}

function Lightbox({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const total = photos.length;
  const step = (d: number) => setIndex((i) => (i + d + total) % total);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      data-ah="lightbox"
      aria-label={t("detail.gallery")}
      className="ah-lightbox"
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between p-2">
          <p aria-live="polite" data-ah-part="counter" className="px-3 text-sm font-semibold">
            {t("detail.gallery.counter", { current: index + 1, total })}
          </p>
          <button type="button" onClick={() => ref.current?.close()} aria-label={t("detail.gallery.close")} className="ah-icon-btn hover:bg-transparent hover:opacity-80" autoFocus>
            <XIcon size={24} />
          </button>
        </div>
        <div className="relative flex-1">
          <Image src={photos[index].src} alt={photos[index].alt} fill unoptimized sizes="100vw" className="object-contain" />
        </div>
        {total > 1 && (
          <div className="flex justify-center gap-4 p-3">
            <button type="button" onClick={() => step(-1)} aria-label={t("detail.gallery.prev")} className="ah-icon-btn hover:bg-transparent hover:opacity-80">
              <ChevronLeftIcon size={28} />
            </button>
            <button type="button" onClick={() => step(1)} aria-label={t("detail.gallery.next")} className="ah-icon-btn hover:bg-transparent hover:opacity-80">
              <ChevronRightIcon size={28} />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
