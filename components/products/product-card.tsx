import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronUp,
  Rocket,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/domain";

interface ProductCardProps {
  product: ProductSummary;
  rank?: number;
  variant?: "card" | "row" | "featured";
}

const PRICING_LABELS: Record<ProductSummary["pricing_model"], string> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
  open_source: "Open Source",
  contact: "Custom",
};

export function ProductCard({
  product,
  rank,
  variant = "card",
}: ProductCardProps) {
  const votes = product.vote_count;

  if (variant === "featured") {
    return (
      <div className="dark-wave-surface group relative flex flex-col justify-between rounded-[28px] p-6 text-white shadow-[0_14px_34px_rgba(13,17,14,0.16)] transition-transform hover:-translate-y-0.5">
        <div className="flex items-start justify-between gap-3">
          {product.logo_url ? (
            <img
              src={product.logo_url}
              alt={product.name}
              className="h-12 w-12 shrink-0 rounded-full border border-white/15 object-cover bg-white"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white font-display text-sm font-bold text-obsidian shadow-xs"
            >
              {product.name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <Link
            href={`/products/${product.slug}`}
            aria-label={`${votes} upvotes for ${product.name}`}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-white backdrop-blur-xs hover:bg-white/20 transition-colors"
          >
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            {votes}
          </Link>
        </div>

        <div className="mt-6">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/products/${product.slug}`}
              className="font-display text-lg font-bold text-white hover:text-emerald-soft transition-colors truncate"
            >
              {product.name}
            </Link>
            {product.verification_status === "verified" && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-emerald-soft"
                aria-label="Verified Nigerian Digital Product"
              />
            )}
          </div>
          <p className="mt-1.5 text-sm text-white/70 line-clamp-2 leading-relaxed">
            {product.tagline}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-emerald-deep/80 border border-emerald-forest/60 px-2.5 py-0.5 text-[11px] font-medium text-white">
              {product.category_name}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
              {PRICING_LABELS[product.pricing_model]}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            aria-label={`Open ${product.name}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-obsidian shadow-sm transition-transform group-hover:scale-105"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const isRow = variant === "row";

  return (
    <div
      className={cn(
        "group relative flex items-center justify-between gap-4 transition-all",
        isRow
          ? "rounded-2xl border border-border-subtle bg-surface px-4 py-3.5 shadow-[0_2px_10px_rgba(13,17,14,0.03)] hover:border-emerald-deep/35 hover:shadow-[0_6px_20px_rgba(13,17,14,0.06)]"
          : "rounded-3xl border border-border-subtle bg-surface p-5 shadow-[0_4px_20px_rgba(13,17,14,0.04)] hover:border-emerald-deep/35 hover:shadow-[0_8px_28px_rgba(13,17,14,0.07)]"
      )}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        {product.logo_url ? (
          <img
            src={product.logo_url}
            alt={product.name}
            className="h-12 w-12 shrink-0 rounded-2xl border border-border-subtle object-cover bg-surface-muted"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-muted font-display text-sm font-bold text-obsidian border border-border-subtle"
          >
            {product.name.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/products/${product.slug}`}
              className="font-display text-base font-bold text-ink hover:text-emerald-deep transition-colors truncate"
            >
              {rank !== undefined ? `${rank}. ${product.name}` : product.name}
            </Link>

            {product.verification_status === "verified" && (
              <span
                title="Verified Nigerian Digital Product"
                aria-label="Verified Nigerian Digital Product"
                className="inline-flex items-center text-emerald-deep"
              >
                <BadgeCheck
                  className="h-4 w-4 fill-emerald-soft"
                  aria-hidden="true"
                />
              </span>
            )}

            {product.is_launching_now && (
              <Badge variant="dark" className="gap-1">
                <Rocket className="h-3 w-3" aria-hidden="true" />
                Launching
              </Badge>
            )}
          </div>

          <p className="mt-0.5 text-sm text-ink-muted line-clamp-2">
            {product.tagline}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <Badge variant="emerald">{product.category_name}</Badge>
            <Badge variant="default">
              {PRICING_LABELS[product.pricing_model]}
            </Badge>
            {!isRow &&
              product.platforms.slice(0, 2).map((platform) => (
                <span
                  key={platform}
                  className="rounded-full bg-surface-muted px-2.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted"
                >
                  {platform}
                </span>
              ))}
            <a
              href={product.website_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${product.name} website (opens in a new tab)`}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-ink-muted hover:text-emerald-deep ml-1"
            >
              Visit <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <Link
        href={`/products/${product.slug}`}
        aria-label={`${votes} upvotes for ${product.name}`}
        className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-border-subtle bg-surface-muted/60 px-3 py-2 min-w-[54px] text-ink hover:border-emerald-deep hover:bg-emerald-soft transition-colors"
      >
        <ChevronUp className="h-4 w-4 text-emerald-deep" aria-hidden="true" />
        <span className="font-mono text-xs font-bold">{votes}</span>
      </Link>
    </div>
  );
}
