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
export function Chip({ tone, icon, children, className }: { tone: ChipTone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-label font-medium tracking-[0.02em] whitespace-nowrap",
        TONE[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
