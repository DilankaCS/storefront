"use client";

import { useState, type ReactNode } from "react";

/**
 * Collapses long content: text marked `data-ah-clamp` is clamped to ~6 lines, and items marked
 * `data-ah-collapsible` are hidden until expanded (CSS: .ah-expandable in globals.css).
 */
export function Expandable({ children, moreLabel, lessLabel }: { children: ReactNode; moreLabel: string; lessLabel: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="ah-expandable" data-expanded={expanded}>
      {children}
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)} className="ah-btn ah-btn-ghost mt-2 -ml-2">
        {expanded ? lessLabel : moreLabel}
      </button>
    </div>
  );
}
