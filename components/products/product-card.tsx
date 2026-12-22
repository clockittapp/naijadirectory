import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  MessageSquare,
  Rocket,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UpvoteButton } from "@/components/products/upvote-button";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/domain";

interface ProductCardProps {
  product: ProductSummary;
  rank?: number;
  variant?: "card" | "row" | "featured";
  initialVoted?: boolean;
  isOwner?: boolean;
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
  initialVoted = false,
  isOwner = false,
}: ProductCardProps) {
  const votes = product.vote_count;

  if (variant === "featured") {
    return (
      <div className="group relative flex flex-col justify-between rounded-2xl border border-emerald-border bg-emerald-soft/70 p-5 text-ink transition-colors hover:border-emerald-deep/40">
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View ${product.name}`}
          className="absolute inset-0 z-0 rounded-2xl"
        />
        <div className="relative z-10 flex items-start justify-between gap-3 pointer-events-none">
          {product.logo_url ? (
            <img
              src={product.logo_url}
              alt={product.name}
              className="h-11 w-11 shrink-0 rounded-full border border-border-subtle object-cover bg-surface"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-border bg-surface font-display text-sm font-bold text-emerald-deep"
            >
              {product.name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="pointer-events-auto relative z-10">
            <UpvoteButton
              productId={product.id}
              productName={product.name}
              initialVotes={votes}
              initialVoted={initialVoted}
              isOwner={isOwner}
              variant="featured"
            />
          </div>
        </div>

        <div className="relative z-10 mt-4 pointer-events-none">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/products/${product.slug}`}
              className="font-display text-base font-bold text-ink hover:text-emerald-deep transition-colors truncate"
            >
              {product.name}
            </Link>
            {product.verification_status === "verified" && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-emerald-deep"
                aria-label="Verified Nigerian Digital Product"
              />
            )}
          </div>
          <p className="mt-1 text-sm text-ink-muted line-clamp-2 leading-relaxed">
            {product.tagline}
          </p>
        </div>

        <div className="relative z-10 mt-4 flex items-center justify-between gap-3 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-surface border border-emerald-border px-2.5 py-0.5 text-[11px] font-medium text-emerald-deep">
              {product.category_name}
            </span>
            <Link
              href={`/products/${product.slug}#feedback`}
              prefetch={false}
              aria-label={`Give feedback on ${product.name}`}
              className="pointer-events-auto relative z-20 inline-flex min-h-[28px] items-center gap-1 whitespace-nowrap rounded-full border border-border-subtle bg-surface px-3 py-1 text-[11px] font-semibold text-ink-muted hover:border-emerald-deep/50 hover:bg-emerald-soft hover:text-emerald-deep active:scale-95 transition-all"
            >
              <MessageSquare className="h-3 w-3 shrink-0" aria-hidden="true" />
              Feedback
            </Link>
          </div>

          <Link
            href={`/products/${product.slug}`}
            aria-label={`Open ${product.name}`}
            className="pointer-events-auto relative z-20 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink hover:border-emerald-deep hover:text-emerald-deep transition-colors"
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
        "group relative flex items-center justify-between gap-4 transition-all duration-150 active:scale-[0.99]",
        isRow
          ? "rounded-2xl border border-border-subtle bg-surface px-4 py-3.5 shadow-[0_2px_10px_rgba(13,17,14,0.03)] hover:border-emerald-deep/35 hover:shadow-[0_6px_20px_rgba(13,17,14,0.06)]"
          : "rounded-3xl border border-border-subtle bg-surface p-5 shadow-[0_4px_20px_rgba(13,17,14,0.04)] hover:border-emerald-deep/35 hover:shadow-[0_8px_28px_rgba(13,17,14,0.07)]"
      )}
    >
      <Link
        href={`/products/${product.slug}`}
        aria-label={`View ${product.name}`}
        className={cn(
          "absolute inset-0 z-0",
          isRow ? "rounded-2xl" : "rounded-3xl"
        )}
      />
      <div className="relative z-10 flex items-start gap-3.5 min-w-0 pointer-events-none">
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
            <Link
              href={`/products/${product.slug}#feedback`}
              prefetch={false}
              aria-label={`Give feedback on ${product.name}`}
              className="pointer-events-auto relative z-20 inline-flex min-h-[28px] items-center gap-1 whitespace-nowrap rounded-full border border-border-subtle bg-surface px-3 py-1 text-[11px] font-semibold text-ink-muted hover:border-emerald-deep/50 hover:bg-emerald-soft hover:text-emerald-deep active:scale-95 transition-all ml-0.5"
            >
              <MessageSquare className="h-3 w-3 shrink-0" aria-hidden="true" />
              Feedback
            </Link>
            <a
              href={product.website_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${product.name} website (opens in a new tab)`}
              className="pointer-events-auto relative z-20 inline-flex min-h-[28px] items-center gap-0.5 whitespace-nowrap px-1.5 text-[11px] font-medium text-ink-muted hover:text-emerald-deep"
            >
              Visit <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="relative z-10 shrink-0">
        <UpvoteButton
          productId={product.id}
          productName={product.name}
          initialVotes={votes}
          initialVoted={initialVoted}
          isOwner={isOwner}
          variant="card"
        />
      </div>
    </div>
  );
}
