/** Loading state for the product detail page: same layout as the real page, so nothing jumps when it loads. */
export function DetailSkeleton() {
  const bar = "animate-pulse rounded-control bg-surface-muted";
  return (
    <div className="ah-container pb-12 pt-4" aria-busy="true">
      <div className={`${bar} mb-4 h-5 w-48`} />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-4">
          <div className={`${bar} order-2 h-9 w-3/4 lg:order-1`} />
          <div className={`${bar} order-3 h-5 w-1/2 lg:order-2`} />
          <div className={`${bar} order-1 aspect-[4/3] w-full lg:order-3 lg:aspect-[2/1]`} style={{ borderRadius: "var(--ah-gallery-radius)" }} />
          <div className={`${bar} order-4 mt-6 h-40 w-full`} />
        </div>
        <div className="hidden lg:block">
          <div className={`${bar} h-56 w-full`} style={{ borderRadius: "var(--ah-booking-card-radius)" }} />
        </div>
      </div>
    </div>
  );
}
