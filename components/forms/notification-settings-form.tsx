"use client";

import * as React from "react";
import type { NotificationPreferences } from "@/modules/notifications/service";
import {
  saveNotificationPreferencesAction,
  type SettingsActionState,
} from "@/app/dashboard/settings/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface NotificationSettingsFormProps {
  initialPrefs: NotificationPreferences;
  email: string | null;
}

const initialState: SettingsActionState = {};

export function NotificationSettingsForm({
  initialPrefs,
  email,
}: NotificationSettingsFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    saveNotificationPreferencesAction,
    initialState
  );

  return (
    <Card className="p-6">
      <h2 className="font-display text-base font-bold text-ink mb-1">
        Email &amp; Notification Settings
      </h2>
      <p className="text-xs text-ink-muted mb-5">
        Control which non-essential emails NaijaDirectory sends to{" "}
        <span className="font-mono text-ink">{email ?? "your email"}</span>.
      </p>

      {state.error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
        >
          {state.success}
        </div>
      )}

      <form action={formAction} className="space-y-3">
        <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
          <span>Product updates from followed founders</span>
          <input
            type="checkbox"
            name="email_product_updates"
            defaultChecked={initialPrefs.email_product_updates}
            className="accent-emerald-deep h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
          <span>Comments and replies on launches</span>
          <input
            type="checkbox"
            name="email_comments"
            defaultChecked={initialPrefs.email_comments}
            className="accent-emerald-deep h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
          <span>Launch approvals and scheduling updates</span>
          <input
            type="checkbox"
            name="email_launch_updates"
            defaultChecked={initialPrefs.email_launch_updates}
            className="accent-emerald-deep h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
          <span>Platform announcements &amp; weekly digest</span>
          <input
            type="checkbox"
            name="email_platform_announcements"
            defaultChecked={initialPrefs.email_platform_announcements}
            className="accent-emerald-deep h-4 w-4"
          />
        </label>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            disabled={isPending}
            className="rounded-full"
          >
            {isPending ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

