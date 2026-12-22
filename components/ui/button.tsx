import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "emerald" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-emerald-deep text-white hover:bg-emerald-forest shadow-xs focus-visible:ring-emerald-deep",
      emerald:
        "bg-emerald-deep text-white font-semibold hover:bg-emerald-forest shadow-xs focus-visible:ring-emerald-deep",
      secondary:
        "bg-surface-muted text-ink hover:bg-border-subtle focus-visible:ring-emerald-deep",
      outline:
        "border border-border-subtle bg-surface text-ink hover:bg-surface-muted focus-visible:ring-emerald-deep",
      ghost:
        "text-ink-muted hover:text-ink hover:bg-surface-muted focus-visible:ring-emerald-deep",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "min-h-8 px-3.5 py-1.5 text-xs rounded-full",
      md: "min-h-10 px-5 py-2 text-sm rounded-full",
      lg: "min-h-12 px-6 py-2.5 text-sm rounded-full",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium text-center leading-tight transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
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
