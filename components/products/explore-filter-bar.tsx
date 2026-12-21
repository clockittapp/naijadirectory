"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import type { Category } from "@/types/domain";
import type { DirectorySortView } from "@/modules/products/types";
import { cn } from "@/lib/utils";

interface ExploreFilterBarProps {
  categories: Category[];
  initialQuery?: string;
  initialCategory?: string;
  initialPricing?: string;
  initialPlatform?: string;
  initialSort?: DirectorySortView;
}

const SORT_OPTIONS: { value: DirectorySortView; label: string }[] = [
  { value: "trending", label: "Trending" },
  { value: "newest", label: "Newest" },
  { value: "most_upvoted", label: "Most Upvoted" },
  { value: "highest_rated", label: "Highest Rated" },
  { value: "recently_updated", label: "Recently Updated" },
  { value: "featured", label: "Featured" },
  { value: "launching_now", label: "Launching Now" },
];

export function ExploreFilterBar({
  categories,
  initialQuery = "",
  initialCategory = "all",
  initialPricing = "",
  initialPlatform = "",
  initialSort = "trending",
}: ExploreFilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = React.useState(initialQuery);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  function updateParams(updates: Record<string, string>) {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === "all") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
    // Reset to page 1 whenever filters change
    next.delete("page");
    const qs = next.toString();
    startTransition(() => {
      router.push(qs ? `/explore?${qs}` : "/explore");
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ q: query.trim() });
  }

  const hasActiveFilters = Boolean(
    initialQuery ||
      initialCategory !== "all" ||
      initialPricing ||
      initialPlatform ||
      initialSort !== "trending"
  );

  return (
    <div
      className={cn(
        "space-y-4 transition-opacity duration-150",
        isPending && "opacity-75"
      )}
      aria-busy={isPending}
    >
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, tagline, category, or tag..."
            aria-label="Search products"
            className="h-11 w-full rounded-xl border border-border-subtle bg-surface pl-10 pr-9 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-emerald-deep"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                if (initialQuery) {
                  updateParams({ q: "" });
                }
              }}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-deep px-5 text-sm font-semibold text-white hover:bg-emerald-forest active:scale-[0.98] disabled:opacity-70 transition-all cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Updating...
            </>
          ) : (
            "Search"
          )}
        </button>
      </form>

      {/* Feed view / sort tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={isPending}
            onClick={() => updateParams({ sort: option.value })}
            aria-pressed={initialSort === option.value}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium active:scale-95 transition-all cursor-pointer",
              initialSort === option.value
                ? "bg-emerald-deep text-white font-semibold shadow-xs"
                : "border border-border-subtle bg-surface text-ink-muted hover:text-ink hover:border-emerald-deep/40"
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* Dropdown filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by category"
          value={initialCategory || "all"}
          disabled={isPending}
          onChange={(e) => updateParams({ category: e.target.value })}
          className="h-9 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-medium text-ink cursor-pointer hover:border-emerald-deep/40 focus:outline-none focus:ring-2 focus:ring-emerald-deep transition-colors"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by pricing model"
          value={initialPricing}
          disabled={isPending}
          onChange={(e) => updateParams({ pricing: e.target.value })}
          className="h-9 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-medium text-ink cursor-pointer hover:border-emerald-deep/40 focus:outline-none focus:ring-2 focus:ring-emerald-deep transition-colors"
        >
          <option value="">All Pricing</option>
          <option value="free">Free</option>
          <option value="freemium">Freemium</option>
          <option value="paid">Paid</option>
          <option value="open_source">Open Source</option>
          <option value="contact">Contact for Pricing</option>
        </select>

        <select
          aria-label="Filter by platform"
          value={initialPlatform}
          disabled={isPending}
          onChange={(e) => updateParams({ platform: e.target.value })}
          className="h-9 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-medium text-ink cursor-pointer hover:border-emerald-deep/40 focus:outline-none focus:ring-2 focus:ring-emerald-deep transition-colors"
        >
          <option value="">All Platforms</option>
          <option value="web">Web</option>
          <option value="ios">iOS</option>
          <option value="android">Android</option>
          <option value="api">API</option>
          <option value="desktop">Desktop</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setQuery("");
              startTransition(() => {
                router.push("/explore");
              });
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-border-subtle bg-surface-muted px-3 text-xs font-medium text-ink-muted hover:text-ink active:scale-95 transition-all cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
