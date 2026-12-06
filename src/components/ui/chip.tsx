import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ChipTone = "good" | "caution" | "serious" | "critical" | "neutral" | "accent";

const TONE: Record<ChipTone, string> = {
  good: "bg-good-soft text-good",
  caution: "bg-caution-soft text-caution",
  serious: "bg-serious-soft text-serious",
  critical: "bg-critical-soft text-critical",
  neutral: "bg-surface-muted text-text-secondary",
  accent: "bg-accent-soft text-accent-hover",
};

/** A status always carries an icon and a word. Colour is never the only signal. */
export function Chip({
  tone,
  icon,
  size = "sm",
  children,
  className,
}: {
  tone: ChipTone;
  icon?: ReactNode;
  /** "md" is for the verdict on a line of the plan: the thing a reader looks for first. */
  size?: "sm" | "md";
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full font-medium whitespace-nowrap",
        size === "md" ? "h-7 gap-1.5 px-3 text-small" : "h-6 gap-1 px-2 text-label tracking-[0.02em]",
        TONE[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
