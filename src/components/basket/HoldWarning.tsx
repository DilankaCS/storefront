"use client";

import Link from "next/link";
import { ClockIcon } from "@/components/icons";

/**
 * Hold notice with one action (docs/ux/basket.md §5), used on a line and on the page:
 * - ending soon: "5 min left · [Keep holding]"
 * - ended: "Hold ended at 11:25 / This item is no longer reserved… · [Add again]" (a link to the product page)
 * One compact row: message on the left, a small outlined button on the right. The title never wraps; if there
 * is really no room, the button moves under it (no sideways scroll). Look: --ah-notice-warning-* tokens.
 */
export function HoldWarning({
  text,
  detail,
  actionLabel,
  busyLabel,
  ariaLabel,
  href,
  busy = false,
  onAction,
  part = "hold-warning",
}: {
  text: string;
  detail?: string;
  actionLabel: string;
  busyLabel?: string;
  /** Link instead of a button (e.g. "Add again" → product page). */
  href?: string;
  /** Fuller name for the button when several are on the page ("Hold Fjord Cruise again"). */
  ariaLabel?: string;
  busy?: boolean;
  onAction?: () => void;
  part?: string;
}) {
  const action = href ? (
    <Link href={href} className={`ah-btn ah-btn-secondary min-h-11 shrink-0 px-2.5 text-sm pointer-fine:min-h-8 ${detail ? actionPlacement : ""}`} aria-label={ariaLabel}>
      {actionLabel}
    </Link>
  ) : (
    <button
      type="button"
      className={`ah-btn ah-btn-secondary min-h-11 shrink-0 px-2.5 text-sm pointer-fine:min-h-8 ${detail ? actionPlacement : ""}`}
      onClick={onAction}
      aria-label={busy ? undefined : ariaLabel}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
    >
      {busy ? busyLabel : actionLabel}
    </button>
  );
  const icon = <ClockIcon size={16} aria-hidden="true" className="mt-px shrink-0" style={{ color: "var(--ah-notice-warning-icon)" }} />;
  const box = {
    background: "var(--ah-notice-warning-bg)",
    borderColor: "var(--ah-notice-warning-border)",
    borderRadius: "var(--ah-notice-radius)",
  };

  // Two lines of text: sized by the space it has (container query), not the screen. Wide: [icon · text · button]
  // in one row, centred. Narrow: the button sits under the text, lined up with it.
  if (detail) {
    return (
      <div data-ah="notice" data-ah-tone="warning" data-ah-part={part} className="@container border text-sm" style={box}>
        <div className="flex flex-col gap-2 py-2 pr-2 pl-2.5 @[22rem]:flex-row @[22rem]:items-center @[22rem]:gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-2 leading-snug">
            {icon}
            <p className="min-w-0">
              <span className="block font-medium">{text}</span>
              <span className="block text-muted">{detail}</span>
            </p>
          </div>
          {action}
        </div>
      </div>
    );
  }

  // One line: "5 min left · [Keep holding]". The text never wraps; if there is really no room, the button moves under it.
  return (
    <div
      data-ah="notice"
      data-ah-tone="warning"
      data-ah-part={part}
      className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border py-1.5 pr-1 pl-2.5 text-sm"
      style={box}
    >
      <p className="flex min-w-0 items-start gap-2 leading-snug">
        {icon}
        <span className="font-medium whitespace-nowrap">{text}</span>
      </p>
      {action}
    </div>
  );
}

/** Narrow: under the text, lined up with it (icon 16px + gap). Wide: right side. */
const actionPlacement = "ml-6 self-start @[22rem]:ml-0 @[22rem]:self-center";
