import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminNotificationsData } from "@/modules/admin/notifications";
import { NotificationsManagementClient } from "@/components/admin/notifications-client";

export default async function AdminNotificationsPage() {
  const session = await requireAdminPermission("manage_notifications");
  const data = await getAdminNotificationsData(session.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Notifications &amp; Email Templates
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage administrator alerts, email preferences, and automated user
          email templates powered by Resend.
        </p>
      </div>

      <NotificationsManagementClient
        notifications={data.notifications}
        templates={data.templates}
        preferences={data.preferences}
      />
    </div>
  );
}

