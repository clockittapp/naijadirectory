import Link from "next/link";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminLaunchesList } from "@/modules/admin/launches";
import { LaunchesManagementClient } from "@/components/admin/launches-manager";
import type { LaunchStatus } from "@/types/domain";

const STATUS_TABS: { value: LaunchStatus | "all"; label: string }[] = [
  { value: "all", label: "All Launches" },
  { value: "pending", label: "Pending Approval" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Live" },
  { value: "completed", label: "Completed" },
  { value: "draft", label: "Draft" },
  { value: "cancelled", label: "Cancelled" },
];

export default async function AdminLaunchesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdminPermission("manage_launches");
  const params = await searchParams;
  const activeStatus = (params.status as LaunchStatus | "all") || "all";
  const launches = await getAdminLaunchesList(activeStatus);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Product Launch Management
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Approve launch announcements, schedule launch dates, feature
          launches, and archive completed campaigns.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={
              tab.value === "all"
                ? "/admin/launches"
                : `/admin/launches?status=${tab.value}`
            }
            className={
              activeStatus === tab.value
                ? "rounded-full bg-emerald-deep px-3.5 py-1.5 text-xs font-semibold text-white"
                : "rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
            }
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <LaunchesManagementClient launches={launches} />
    </div>
  );
}
