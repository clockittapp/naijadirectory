import { requireAdminPermission } from "@/modules/authentication/service";
import { isSuperAdmin } from "@/lib/permissions/roles";
import { getPlatformSettingsData } from "@/modules/admin/platform";
import { SettingsClient } from "@/components/admin/settings-client";

export default async function AdminSettingsPage() {
  const session = await requireAdminPermission("manage_settings");
  const data = await getPlatformSettingsData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Platform Settings &amp; Permissions
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Configure NaijaDirectory branding, SEO defaults, submission rules,
          moderation policies, security settings, and role permissions.
        </p>
      </div>

      <SettingsClient
        settings={data.settings}
        rolePermissions={data.rolePermissions}
        adminAccounts={data.adminAccounts}
        isSuperAdmin={isSuperAdmin(session.profile?.role)}
      />
    </div>
  );
}

