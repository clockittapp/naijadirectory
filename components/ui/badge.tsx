import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "emerald" | "citron" | "sky" | "dark";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-surface-muted text-ink-muted border border-border-subtle",
    emerald: "bg-[#E6F4EA] text-emerald-deep border border-[#C7E6D0]",
    citron: "bg-[#F1FAD4] text-[#3F590B] border border-[#D9EE9B]",
    sky: "bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]",
    dark: "bg-ink text-white border border-ink",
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

