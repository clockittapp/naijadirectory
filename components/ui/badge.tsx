import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "emerald" | "dark" | "outline";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-surface-muted text-ink-muted border border-border-subtle",
    emerald: "bg-emerald-soft text-emerald-deep border border-emerald-border",
    dark: "bg-surface-muted text-ink border border-border-subtle",
    outline: "bg-surface text-ink border border-border-subtle",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-tight",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
