import { cn } from "@/lib/utils";

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-xs",
  lg: "h-16 w-16 text-xl",
  xl: "h-24 w-24 text-2xl",
};

const SIZE_PX: Record<NonNullable<AvatarProps["size"]>, number> = {
  xs: 24,
  sm: 32,
  md: 36,
  lg: 64,
  xl: 96,
};

export function Avatar({
  src,
  name,
  size = "md",
  className,
}: AvatarProps) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "ND";

  if (src) {
    const dimension = SIZE_PX[size];
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={dimension}
        height={dimension}
        loading="lazy"
        decoding="async"
        className={cn(
          "shrink-0 rounded-full object-cover border border-border-subtle bg-surface-muted",
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-emerald-deep text-white font-display font-bold border border-border-subtle select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {initials}
    </span>
  );
}
