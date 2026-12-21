import { Search } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminReviewsList } from "@/modules/admin/reviews";
import { Card } from "@/components/ui/card";
import { ReviewsModerationClient } from "@/components/admin/reviews-client";
import type { ReviewModerationStatus } from "@/types/domain";

interface AdminReviewsPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    rating?: string;
    page?: string;
  }>;
}

export default async function AdminReviewsPage({
  searchParams,
}: AdminReviewsPageProps) {
  await requireAdminPermission("moderate_reviews");
  const params = await searchParams;
  const search = params.search ?? "";
  const status =
    (params.status as ReviewModerationStatus | "flagged" | "all") || "all";
  const rating =
    params.rating && params.rating !== "all" ? Number(params.rating) : "all";
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const { items, total } = await getAdminReviewsList({
    search,
    status,
    rating,
    page,
    pageSize: 20,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Product Reviews Moderation
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Approve, reject, hide, flag, or remove spam reviews ({total} total).
          Only approved reviews appear publicly. All actions are logged.
        </p>
      </div>

      <Card className="p-4">
        <form
          method="get"
          action="/admin/reviews"
          className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search by product name, reviewer, or review text..."
              className="h-10 w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-xs text-ink"
            />
          </div>

          <select
            name="status"
            defaultValue={status}
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          >
            <option value="all">All Statuses</option>
            <option value="active">Approved (Public)</option>
            <option value="pending">Pending</option>
            <option value="flagged">Flagged</option>
            <option value="hidden">Hidden</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            name="rating"
            defaultValue={String(rating)}
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          >
            <option value="all">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>

          <button
            type="submit"
            className="h-10 rounded-xl bg-obsidian px-4 text-xs font-semibold text-white hover:bg-emerald-deep cursor-pointer"
          >
            Filter
          </button>
        </form>
      </Card>

      <ReviewsModerationClient items={items} />
    </div>
  );
}

