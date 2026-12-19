"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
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
    router.push(`/explore?${next.toString()}`);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ q: query.trim() });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, tagline, category, or tag..."
            aria-label="Search products"
            className="h-11 w-full rounded-xl border border-border-subtle bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-emerald-deep"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-xl bg-emerald-deep px-5 text-sm font-semibold text-white hover:bg-emerald-forest transition-colors cursor-pointer"
        >
          Search
        </button>
      </form>

      {/* Feed view / sort tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => updateParams({ sort: option.value })}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              initialSort === option.value
                ? "bg-emerald-deep text-white font-semibold"
                : "border border-border-subtle bg-surface text-ink-muted hover:text-ink"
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
          onChange={(e) => updateParams({ category: e.target.value })}
          className="h-9 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-medium text-ink"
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
          onChange={(e) => updateParams({ pricing: e.target.value })}
          className="h-9 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-medium text-ink"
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
          onChange={(e) => updateParams({ platform: e.target.value })}
          className="h-9 rounded-xl border border-border-subtle bg-surface px-3 text-xs font-medium text-ink"
        >
          <option value="">All Platforms</option>
          <option value="web">Web</option>
          <option value="ios">iOS</option>
          <option value="android">Android</option>
          <option value="api">API</option>
          <option value="desktop">Desktop</option>
        </select>

        {(initialQuery || initialCategory !== "all" || initialPricing || initialPlatform) && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              router.push("/explore");
            }}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-border-subtle bg-surface-muted px-3 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
