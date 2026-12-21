import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminProductsList } from "@/modules/admin/products";
import { getAdminTaxonomyData } from "@/modules/admin/taxonomy";
import { Card } from "@/components/ui/card";
import { ProductsTableClient } from "@/components/admin/products-table";
import type { PublicationStatus } from "@/types/domain";

interface AdminProductsPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  }>;
}

export default async function AdminProductsPage({
  searchParams,
}: AdminProductsPageProps) {
  await requireAdminPermission("manage_products");
  const params = await searchParams;
  const search = params.search ?? "";
  const categoryId = params.category ?? "all";
  const status = (params.status as PublicationStatus | "all") ?? "published";
  const dateFrom = params.dateFrom ?? "";
  const dateTo = params.dateTo ?? "";
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [{ items, total, pageSize }, { categories }] = await Promise.all([
    getAdminProductsList({
      search,
      categoryId,
      status,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page,
      pageSize: 15,
    }),
    getAdminTaxonomyData(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Published Products
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Edit, categorize, feature, suspend, or archive directory listings (
            {total} matching).
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <form
          method="get"
          action="/admin/products"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-center"
        >
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search by product name or URL..."
              className="h-10 w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-xs text-ink"
            />
          </div>

          <select
            name="category"
            defaultValue={categoryId}
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            name="status"
            defaultValue={status}
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          >
            <option value="published">Published</option>
            <option value="approved">Approved (Unpublished)</option>
            <option value="suspended">Suspended</option>
            <option value="archived">Archived</option>
            <option value="all">All Statuses</option>
          </select>

          <input
            type="date"
            name="dateFrom"
            defaultValue={dateFrom}
            aria-label="Published from date"
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          />

          <button
            type="submit"
            className="h-10 rounded-xl bg-obsidian px-4 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors cursor-pointer"
          >
            Filter Listings
          </button>
        </form>
      </Card>

      <ProductsTableClient items={items} />

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/admin/products?status=${status}&category=${categoryId}&search=${encodeURIComponent(search)}&page=${page - 1}`}
                className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 font-medium text-ink"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/admin/products?status=${status}&category=${categoryId}&search=${encodeURIComponent(search)}&page=${page + 1}`}
                className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 font-medium text-ink"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

