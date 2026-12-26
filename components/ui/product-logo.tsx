"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProductLogoProps {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  rounded?: "lg" | "xl" | "full";
  priority?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProductLogoProps["size"]>, string> = {
  xs: "h-6 w-6",
  sm: "h-9 w-9",
  md: "h-11 w-11",
  lg: "h-16 w-16",
};

const SIZE_PX: Record<NonNullable<ProductLogoProps["size"]>, number> = {
  xs: 24,
  sm: 36,
  md: 44,
  lg: 64,
};

const ROUNDED_CLASSES: Record<
  NonNullable<ProductLogoProps["rounded"]>,
  string
> = {
  lg: "rounded-lg",
  xl: "rounded-xl",
  full: "rounded-full",
};

/**
 * Renders a product's actual logo image when available.
 * Returns null if no logo URL is provided or if loading fails (never renders letter monograms).
 */
export function ProductLogo({
  src,
  name,
  size = "md",
  rounded = "xl",
  priority = false,
  className,
}: ProductLogoProps) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanSrc = src?.trim();
  if (!cleanSrc || failed) {
    return null;
  }

  const dimension = SIZE_PX[size];

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cleanSrc}
      alt={name}
      width={dimension}
      height={dimension}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(
        "shrink-0 border border-border-subtle bg-surface object-cover",
        SIZE_CLASSES[size],
        ROUNDED_CLASSES[rounded],
        className
      )}
    />
  );
}
