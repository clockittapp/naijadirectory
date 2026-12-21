import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { isSuperAdmin } from "@/lib/permissions/roles";
import {
  getAdminUsersList,
  getOwnershipClaimsList,
} from "@/modules/admin/users";
import { Card } from "@/components/ui/card";
import { UsersManagementClient } from "@/components/admin/users-client";
import type { AccountStatus, UserRole } from "@/types/domain";

interface AdminUsersPageProps {
  searchParams: Promise<{
    tab?: string;
    search?: string;
    role?: string;
    status?: string;
    page?: string;
  }>;
}

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  const session = await requireAdminPermission("manage_users");
  const params = await searchParams;
  const activeTab = params.tab === "claims" ? "claims" : "users";
  const search = params.search ?? "";
  const role = (params.role as UserRole | "all") || "all";
  const status = (params.status as AccountStatus | "all") || "all";
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [usersRes, claims] = await Promise.all([
    getAdminUsersList({ search, role, status, page, pageSize: 20 }),
    getOwnershipClaimsList("all"),
  ]);

  const pendingClaimsCount = claims.filter((c) => c.status === "pending").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Founders, Users &amp; Ownership Claims
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage registered accounts, verify founders, and review product
          ownership claims.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/users"
          className={
            activeTab === "users"
              ? "rounded-full bg-emerald-deep px-4 py-1.5 text-xs font-semibold text-white"
              : "rounded-full border border-border-subtle bg-surface px-4 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          }
        >
          Registered Users ({usersRes.total})
        </Link>
        <Link
          href="/admin/users?tab=claims"
          className={
            activeTab === "claims"
              ? "rounded-full bg-emerald-deep px-4 py-1.5 text-xs font-semibold text-white"
              : "rounded-full border border-border-subtle bg-surface px-4 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          }
        >
          Ownership Claims ({pendingClaimsCount} pending)
        </Link>
      </div>

      {activeTab === "users" && (
        <Card className="p-4">
          <form
            method="get"
            action="/admin/users"
            className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                type="search"
                name="search"
                defaultValue={search}
                placeholder="Search by name, username, or email..."
                className="h-10 w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-xs text-ink"
              />
            </div>

            <select
              name="role"
              defaultValue={role}
              className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
            >
              <option value="all">All Account Types</option>
              <option value="founder">Founders</option>
              <option value="member">Members</option>
              <option value="moderator">Moderators</option>
              <option value="admin">Admins</option>
              <option value="super_admin">Super Admins</option>
            </select>

            <select
              name="status"
              defaultValue={status}
              className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>

            <button
              type="submit"
              className="h-10 rounded-xl bg-obsidian px-4 text-xs font-semibold text-white hover:bg-emerald-deep cursor-pointer"
            >
              Filter
            </button>
          </form>
        </Card>
      )}

      <UsersManagementClient
        users={usersRes.items}
        claims={claims}
        isSuperAdmin={isSuperAdmin(session.profile?.role)}
        activeTab={activeTab}
      />
    </div>
  );
}

