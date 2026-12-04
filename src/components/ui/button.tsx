import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "sm";

const VARIANT: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover disabled:bg-border-strong disabled:text-surface",
  secondary: "bg-surface text-text border border-border-strong hover:bg-surface-muted disabled:text-text-muted",
  ghost: "text-text-secondary hover:bg-surface-muted disabled:text-text-muted",
};

const SIZE: Record<Size, string> = {
  md: "h-9 px-3 text-body",
  sm: "h-8 px-2 text-small",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed",
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...props}
    />
  );
}
