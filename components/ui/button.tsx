import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "citron" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-emerald-deep text-white hover:bg-emerald-forest shadow-xs focus-visible:ring-emerald-deep",
      citron:
        "bg-citron text-ink font-semibold hover:bg-citron-hover shadow-xs focus-visible:ring-citron",
      secondary:
        "bg-surface-muted text-ink hover:bg-[#E4E9DD] focus-visible:ring-emerald-deep",
      outline:
        "border border-border-subtle bg-surface text-ink hover:bg-surface-muted focus-visible:ring-emerald-deep",
      ghost:
        "text-ink-muted hover:text-ink hover:bg-surface-muted focus-visible:ring-emerald-deep",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg",
      md: "h-10 px-4 text-sm rounded-xl",
      lg: "h-11 px-5 text-sm rounded-xl",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

