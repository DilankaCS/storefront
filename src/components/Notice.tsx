import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ClockIcon } from "@/components/icons";

export type NoticeTone = "info" | "success" | "warning" | "danger";

const icons: Record<NoticeTone, ReactNode> = {
  info: <ClockIcon size={18} />,
  success: <CheckIcon size={18} />,
  warning: <ClockIcon size={18} />,
  danger: <AlertIcon size={18} />,
};

/**
 * Inline notice: a tinted box with an icon. Text stays in the body colour (contrast holds for any theme);
 * only the icon, tint and border carry the tone. Look: --ah-notice-* tokens.
 * Pass `role` ("status" / "alert") only when the notice appears in response to something the user did.
 */
export function Notice({
  tone,
  children,
  icon,
  role,
  className = "",
  part,
}: {
  tone: NoticeTone;
  children: ReactNode;
  icon?: ReactNode;
  role?: "status" | "alert";
  className?: string;
  part?: string;
}) {
  return (
    <div
      role={role}
      data-ah="notice"
      data-ah-part={part}
      data-ah-tone={tone}
      className={`flex items-center gap-2.5 border px-3 py-2.5 text-sm ${className}`}
      style={{
        background: `var(--ah-notice-${tone}-bg)`,
        borderColor: `var(--ah-notice-${tone}-border)`,
        borderRadius: "var(--ah-notice-radius)",
      }}
    >
      <span aria-hidden="true" className="shrink-0" style={{ color: `var(--ah-notice-${tone}-icon)` }}>
        {icon ?? icons[tone]}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
