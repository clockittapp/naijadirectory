import Link from "next/link";
import { ArrowUpRight, BadgeCheck, ChevronUp, Rocket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ProductSummary } from "@/types/domain";

interface ProductCardProps {
  product: ProductSummary;
}

const PRICING_LABELS: Record<ProductSummary["pricing_model"], string> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
  open_source: "Open Source",
  contact: "Custom",
};

export function ProductCard({ product }: ProductCardProps) {
  const votes = product.vote_count;

  return (
    <div className="group relative flex items-start justify-between gap-4 rounded-2xl border border-border-subtle bg-surface p-4 transition-all hover:border-emerald-deep/30 hover:shadow-[0_4px_16px_rgba(11,59,36,0.06)]">
      <div className="flex items-start gap-3.5 min-w-0">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-muted font-display text-lg font-bold text-emerald-deep"
        >
          {product.name.slice(0, 2).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/products/${product.slug}`}
              className="font-display text-base font-semibold text-ink hover:text-emerald-deep transition-colors truncate"
            >
              {product.name}
            </Link>

            {product.verification_status === "verified" && (
              <span
                title="Verified Nigerian Digital Product"
                aria-label="Verified Nigerian Digital Product"
                className="inline-flex items-center text-sky-700"
              >
                <BadgeCheck className="h-4 w-4 fill-sky-100" aria-hidden="true" />
              </span>
            )}

            {product.is_launching_now && (
              <Badge variant="citron" className="gap-1">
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
            {product.platforms.slice(0, 2).map((platform) => (
              <span
                key={platform}
                className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[10px] uppercase text-ink-muted"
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

      <div
        aria-label={`${votes} upvotes for ${product.name}`}
        className={cn(
          "flex shrink-0 flex-col items-center justify-center rounded-xl border border-border-subtle bg-canvas px-3 py-2 min-w-[54px] text-ink"
        )}
      >
        <ChevronUp className="h-4 w-4" aria-hidden="true" />
        <span className="font-mono text-xs font-semibold">{votes}</span>
      </div>
    </div>
  );
}

