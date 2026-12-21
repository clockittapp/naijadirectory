"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Save, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import {
  updatePlatformSettingServerAction,
  updateRolePermissionsServerAction,
} from "@/app/admin/settings/actions";
import type { PlatformSettingRow } from "@/modules/admin/platform";
import type { AdminPermission } from "@/types/domain";

const PERMISSION_LABELS: { key: AdminPermission; label: string }[] = [
  { key: "view_overview", label: "View Overview Dashboard" },
  { key: "manage_submissions", label: "Review Submissions" },
  { key: "publish_products", label: "Publish Products" },
  { key: "manage_products", label: "Edit & Manage Published Products" },
  { key: "moderate_reviews", label: "Moderate Reviews & Abuse Reports" },
  { key: "manage_users", label: "Manage Founders, Users & Ownership Claims" },
  { key: "manage_categories", label: "Manage Categories & Tags" },
  { key: "manage_featured", label: "Manage Featured Products" },
  { key: "manage_launches", label: "Manage Product Launches" },
  { key: "view_analytics", label: "View Reports & Analytics" },
  { key: "manage_notifications", label: "Manage Notifications & Email Templates" },
  { key: "manage_content", label: "Manage Website Content" },
  { key: "manage_settings", label: "Configure Platform Settings" },
  { key: "view_logs", label: "View Admin Activity Logs" },
  { key: "manage_admins", label: "Manage Admin Accounts & Permissions" },
];

export function SettingsClient({
  settings,
  rolePermissions,
  adminAccounts,
  isSuperAdmin,
}: {
  settings: PlatformSettingRow[];
  rolePermissions: { role: string; permissions: Record<AdminPermission, boolean> }[];
  adminAccounts: {
    id: string;
    display_name: string;
    username: string;
    role: string;
  }[];
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const [settingValues, setSettingValues] = React.useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        settings.map((s) => [s.setting_key, JSON.stringify(s.value, null, 2)])
      )
  );

  const [permsState, setPermsState] = React.useState<
    Record<string, Record<AdminPermission, boolean>>
  >(() =>
    Object.fromEntries(rolePermissions.map((r) => [r.role, r.permissions]))
  );

  const handleSaveSetting = async (key: string) => {
    setBusy(true);
    try {
      const res = await updatePlatformSettingServerAction({
        settingKey: key,
        valueJson: settingValues[key] ?? "{}",
      });
      if (!res.ok) {
        toast({ title: "Save failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: `Saved ${key.replace(/_/g, " ")}`,
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const togglePerm = (role: string, perm: AdminPermission) => {
    setPermsState((prev) => ({
      ...prev,
      [role]: {
        ...(prev[role] ?? {}),
        [perm]: !prev[role]?.[perm],
      },
    }));
  };

  const handleSavePerms = async (role: string) => {
    setBusy(true);
    try {
      const res = await updateRolePermissionsServerAction({
        role,
        permissions: permsState[role],
      });
      if (!res.ok) {
        toast({ title: "Save failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: `Updated ${role} permissions`,
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Platform Configurations */}
      <section className="grid gap-6 md:grid-cols-2">
        {settings.map((setting) => (
          <Card key={setting.id} className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-ink capitalize">
                {setting.setting_key.replace(/_/g, " ")}
              </h2>
              <span className="text-[10px] font-mono text-ink-muted">
                Updated {new Date(setting.updated_at).toLocaleDateString()}
              </span>
            </div>
            <textarea
              value={settingValues[setting.setting_key] ?? "{}"}
              onChange={(e) =>
                setSettingValues((prev) => ({
                  ...prev,
                  [setting.setting_key]: e.target.value,
                }))
              }
              rows={6}
              className="w-full rounded-2xl border border-border-subtle bg-canvas p-3 font-mono text-xs text-ink"
            />
            <div className="flex justify-end">
              <Button
                type="button"
                variant="emerald"
                size="sm"
                disabled={busy}
                onClick={() => handleSaveSetting(setting.setting_key)}
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
            </div>
          </Card>
        ))}
      </section>

      {/* Administrator Accounts */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Administrator &amp; Moderator Accounts
            </h2>
            <p className="text-xs text-ink-muted">
              Promote or demote roles from the Founders &amp; Users page
              (Super Admin only).
            </p>
          </div>
          <Link
            href="/admin/users"
            className="text-xs font-semibold text-emerald-deep hover:underline"
          >
            Manage in Users →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {adminAccounts.map((acc) => (
            <div
              key={acc.id}
              className="flex items-center justify-between rounded-2xl border border-border-subtle bg-canvas px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">
                  {acc.display_name}
                </p>
                <p className="font-mono text-[11px] text-ink-muted">
                  @{acc.username}
                </p>
              </div>
              <Badge variant="emerald" className="uppercase">
                {acc.role.replace("_", " ")}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* Configurable Role Permissions (Super Admin) */}
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-deep" />
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Role-Based Access Control (RBAC)
            </h2>
            <p className="text-xs text-ink-muted">
              {isSuperAdmin
                ? "Configure granular permissions for Admin and Moderator roles."
                : "View role permissions. Only Super Admins can modify permissions."}
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {["moderator", "admin"].map((role) => (
            <div
              key={role}
              className="rounded-2xl border border-border-subtle bg-canvas p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-ink capitalize">
                  {role} Permissions
                </h3>
                {isSuperAdmin && (
                  <Button
                    type="button"
                    variant="emerald"
                    size="sm"
                    disabled={busy}
                    onClick={() => handleSavePerms(role)}
                  >
                    Save {role}
                  </Button>
                )}
              </div>

              <div className="space-y-2">
                {PERMISSION_LABELS.map((p) => (
                  <label
                    key={p.key}
                    className="flex items-center justify-between gap-2 text-xs text-ink cursor-pointer"
                  >
                    <span>{p.label}</span>
                    <input
                      type="checkbox"
                      disabled={!isSuperAdmin || busy}
                      checked={Boolean(permsState[role]?.[p.key])}
                      onChange={() => togglePerm(role, p.key)}
                      className="h-4 w-4 accent-emerald-deep"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
