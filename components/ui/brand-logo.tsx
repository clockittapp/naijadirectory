import * as React from "react";
import { cn } from "@/lib/utils";

export interface NaijaFolderIconProps {
  className?: string;
  size?: number;
}

/**
 * NaijaDirectory folder icon: vibrant green folder silhouette with the stylized white "N" mark.
 */
export function NaijaFolderIcon({
  className,
  size = 36,
}: NaijaFolderIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Green folder body */}
      <path
        d="M14 6H36.5C40.4 6 43.9 7.8 46.2 10.8L49.4 15C50.7 16.7 52.7 17.7 54.8 17.7H86C91.5 17.7 96 22.2 96 27.7V76C96 81.5 91.5 86 86 86H14C8.5 86 4 81.5 4 76V16C4 10.5 8.5 6 14 6Z"
        fill="#00B140"
      />
      {/* Stylized white "N" ribbon inside the folder */}
      <path
        d="M10 66.5C10 63.2 12.2 60.5 15.2 59.5C18.5 58.4 20.8 55.3 20.8 51.8V41.5C20.8 34.6 26.4 29 33.3 29H40.5C43.5 29 46.3 30.3 48.3 32.5L67.8 54.2C69.4 56 72.3 54.9 72.3 52.5V35.5C72.3 31.9 75.2 29 78.8 29H82C85.9 29 89 32.1 89 36V65.5C89 72.4 83.4 78 76.5 78H67.2C63.8 78 60.6 76.5 58.4 73.9L37.8 49.5C36.2 47.6 33.2 48.8 33.2 51.2V67C33.2 70.3 30.5 73 27.2 73H16.5C12.9 73 10 70.1 10 66.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export interface BrandLogoProps {
  /**
   * "light" for white/light backgrounds ("Naija" in black).
   * "dark" for black/dark backgrounds ("Naija" in white).
   * "Directory" is always green.
   */
  tone?: "light" | "dark";
  /** Size preset for the icon and wordmark */
  size?: "sm" | "md" | "lg";
  /** Whether to show the "NaijaDirectory" wordmark next to the folder icon */
  showText?: boolean;
  /** Responsive class for hiding/showing the wordmark (e.g. "hidden sm:inline-flex") */
  textClassName?: string;
  className?: string;
}

const ICON_SIZES = {
  sm: 28,
  md: 36,
  lg: 42,
} as const;

const TEXT_SIZES = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-xl",
} as const;

export function BrandLogo({
  tone = "light",
  size = "md",
  showText = true,
  textClassName,
  className,
}: BrandLogoProps) {
  const naijaColor = tone === "dark" ? "text-white" : "text-ink";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <NaijaFolderIcon size={ICON_SIZES[size]} />
      {showText && (
        <span
          className={cn(
            "font-display font-bold tracking-tight leading-none",
            TEXT_SIZES[size],
            textClassName
          )}
        >
          <span className={naijaColor}>Naija</span>
          <span className="text-[#00B140]">Directory</span>
        </span>
      )}
    </span>
  );
}

