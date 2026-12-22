"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  ShieldAlert,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useToast } from "@/components/admin/toast";
import {
  ownershipClaimServerAction,
  userRoleServerAction,
  userStatusServerAction,
} from "@/app/admin/users/actions";
import type { AdminUserRow, OwnershipClaimRow } from "@/modules/admin/users";
import type { UserRole } from "@/types/domain";

export function UsersManagementClient({
  users,
  claims,
  isSuperAdmin,
  activeTab,
}: {
  users: AdminUserRow[];
  claims: OwnershipClaimRow[];
  isSuperAdmin: boolean;
  activeTab: "users" | "claims";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [modal, setModal] = React.useState<{
    open: boolean;
    kind: "suspend" | "reject_claim" | null;
    targetId?: string;
    label?: string;
  }>({ open: false, kind: null });

  const handleUserAction = async (
    targetUserId: string,
    action: "suspend" | "reactivate" | "verify" | "unverify",
    reason?: string
  ) => {
    setBusyId(targetUserId);
    try {
      const res = await userStatusServerAction({
        targetUserId,
        action,
        reason,
      });
      if (!res.ok) {
        toast({ title: "Action failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "User account updated", variant: "success" });
        router.refresh();
      }
    } finally {
      setBusyId(null);
      setModal({ open: false, kind: null });
    }
  };

  const handleRoleChange = async (targetUserId: string, newRole: UserRole) => {
    setBusyId(targetUserId);
    try {
      const res = await userRoleServerAction({ targetUserId, newRole });
      if (!res.ok) {
        toast({ title: "Role update failed", description: res.error, variant: "error" });
      } else {
        toast({ title: `Role updated to ${newRole}`, variant: "success" });
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleClaim = async (
    claimId: string,
    decision: "verified" | "rejected",
    notes?: string
  ) => {
    setBusyId(claimId);
    try {
      const res = await ownershipClaimServerAction({
        claimId,
        decision,
        notes,
      });
      if (!res.ok) {
        toast({ title: "Claim failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: `Ownership claim ${decision}`,
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setBusyId(null);
      setModal({ open: false, kind: null });
    }
  };

  if (activeTab === "claims") {
    return (
      <div className="space-y-4">
        {claims.length === 0 ? (
          <Card className="p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No ownership claims
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Founder requests to claim unclaimed community listings appear here.
            </p>
          </Card>
        ) : (
          claims.map((claim) => (
            <Card key={claim.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/products/${claim.productSlug}`}
                    target="_blank"
                    className="font-display text-base font-bold text-ink hover:text-emerald-deep"
                  >
                    {claim.productName}
                  </Link>
                  <Badge
                    variant={
                      claim.status === "verified"
                        ? "emerald"
                        : claim.status === "rejected"
                        ? "dark"
                        : "default"
                    }
                    className="capitalize"
                  >
                    {claim.status}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {claim.verification_type.replace(/_/g, " ")}
                  </Badge>
                </div>
                <p className="text-xs text-ink-muted">
                  Claimant:{" "}
                  <strong className="text-ink">{claim.claimantName}</strong> (@
                  {claim.claimantUsername}) ·{" "}
                  {new Date(claim.created_at).toLocaleString()}
                </p>
                {claim.evidence_reference && (
                  <p className="text-xs text-ink bg-canvas rounded-xl p-2.5 border border-border-subtle">
                    Evidence: {claim.evidence_reference}
                  </p>
                )}
              </div>

              {claim.status === "pending" && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === claim.id}
                    onClick={() => handleClaim(claim.id, "verified")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-deep px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verify &amp; Transfer Ownership
                  </button>
                  <button
                    type="button"
                    disabled={busyId === claim.id}
                    onClick={() =>
                      setModal({
                        open: true,
                        kind: "reject_claim",
                        targetId: claim.id,
                        label: claim.productName,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject Claim
                  </button>
                </div>
              )}
            </Card>
          ))
        )}

        <ConfirmModal
          open={modal.open}
          title={`Reject Ownership Claim for ${modal.label ?? "Product"}`}
          description="Provide a reason explaining why the ownership claim could not be verified."
          destructive={true}
          requireReason={true}
          isSubmitting={Boolean(busyId)}
          onCancel={() => setModal({ open: false, kind: null })}
          onConfirm={async (reason) => {
            if (modal.kind === "reject_claim" && modal.targetId) {
              await handleClaim(modal.targetId, "rejected", reason);
            }
          }}
        />
      </div>
    );
  }

  return (
    <Card className="overflow-hidden">
      {users.length === 0 ? (
        <div className="p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-ink">
            No users found
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Adjust your search or role filter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3">User / Founder</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Account Type</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-xs">
              {users.map((u) => {
                const busy = busyId === u.id;
                return (
                  <tr key={u.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-ink">
                          {u.display_name}
                        </span>
                        {u.is_verified && (
                          <BadgeCheck
                            className="h-4 w-4 text-emerald-deep shrink-0"
                            aria-label="Verified account"
                          />
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-ink-muted">
                        @{u.username}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted font-mono text-[11px]">
                      {u.email ?? "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      {isSuperAdmin ? (
                        <select
                          value={u.role}
                          disabled={busy}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          className="h-8 rounded-lg border border-border-subtle bg-canvas px-2 text-xs text-ink capitalize"
                        >
                          <option value="member">Member</option>
                          <option value="founder">Founder</option>
                          <option value="moderator">Moderator</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      ) : (
                        <Badge variant="outline" className="capitalize">
                          {u.role.replace("_", " ")}
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      {u.submittedProductsCount} submitted ·{" "}
                      {u.ownedProductsCount} owned
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          u.account_status === "active" ? "emerald" : "dark"
                        }
                        className="capitalize"
                      >
                        {u.account_status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          href={`/founders/${u.username}`}
                          target="_blank"
                          className="rounded-full border border-border-subtle px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
                        >
                          Profile
                        </Link>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleUserAction(
                              u.id,
                              u.is_verified ? "unverify" : "verify"
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-border px-2.5 py-1 text-[11px] font-semibold text-emerald-deep hover:bg-emerald-soft cursor-pointer whitespace-nowrap"
                        >
                          <UserCheck className="h-3 w-3 shrink-0" />
                          {u.is_verified ? "Unverify" : "Verify"}
                        </button>
                        {u.account_status === "active" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setModal({
                                open: true,
                                kind: "suspend",
                                targetId: u.id,
                                label: u.display_name,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer whitespace-nowrap"
                          >
                            <ShieldAlert className="h-3 w-3 shrink-0" />
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleUserAction(u.id, "reactivate")}
                            className="rounded-full bg-emerald-deep px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-forest cursor-pointer whitespace-nowrap"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={modal.open}
        title={`Suspend ${modal.label ?? "User"}`}
        description="Suspended accounts cannot submit new products or post reviews until reactivated."
        destructive={true}
        requireReason={true}
        isSubmitting={Boolean(busyId)}
        onCancel={() => setModal({ open: false, kind: null })}
        onConfirm={async (reason) => {
          if (modal.kind === "suspend" && modal.targetId) {
            await handleUserAction(modal.targetId, "suspend", reason);
          }
        }}
      />
    </Card>
  );
}
