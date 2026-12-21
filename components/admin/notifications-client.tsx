"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Mail, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import {
  markAllReadServerAction,
  updateAdminNotifPrefsAction,
  updateEmailTemplateServerAction,
} from "@/app/admin/notifications/actions";
import type { EmailTemplateRow } from "@/modules/admin/notifications";

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  target_url: string | null;
  read_at: string | null;
  created_at: string;
}

export function NotificationsManagementClient({
  notifications,
  templates,
  preferences,
}: {
  notifications: NotificationRow[];
  templates: EmailTemplateRow[];
  preferences: {
    email_product_updates: boolean;
    email_comments: boolean;
    email_launch_updates: boolean;
    email_platform_announcements: boolean;
  };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const [prefs, setPrefs] = React.useState(preferences);
  const [editingTemplate, setEditingTemplate] =
    React.useState<EmailTemplateRow | null>(templates[0] ?? null);
  const [subject, setSubject] = React.useState(templates[0]?.subject ?? "");
  const [bodyHtml, setBodyHtml] = React.useState(
    templates[0]?.body_html ?? ""
  );
  const [isActive, setIsActive] = React.useState(
    templates[0]?.is_active ?? true
  );

  const selectTemplate = (t: EmailTemplateRow) => {
    setEditingTemplate(t);
    setSubject(t.subject);
    setBodyHtml(t.body_html);
    setIsActive(t.is_active);
  };

  const handleMarkAllRead = async () => {
    setBusy(true);
    try {
      await markAllReadServerAction();
      toast({ title: "All notifications marked read", variant: "success" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await updateAdminNotifPrefsAction(prefs);
      if (res.ok) {
        toast({ title: "Notification preferences saved", variant: "success" });
      } else {
        toast({ title: "Failed", description: res.error, variant: "error" });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate) return;
    setBusy(true);
    try {
      const res = await updateEmailTemplateServerAction({
        templateId: editingTemplate.id,
        subject,
        bodyHtml,
        isActive,
      });
      if (!res.ok) {
        toast({ title: "Save failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Email template updated", variant: "success" });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Admin Inbox & Preferences */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-emerald-deep" />
              <h2 className="font-display text-base font-bold text-ink">
                Admin Notifications ({notifications.length})
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </Button>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-ink-muted py-6 text-center">
              No notifications yet. New submissions, claims, reviews, and
              reports will appear here.
            </p>
          ) : (
            <div className="divide-y divide-border-subtle">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="py-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-ink">
                        {n.title}
                      </p>
                      {!n.read_at && <Badge variant="emerald">New</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">{n.body}</p>
                    <p className="mt-1 text-[10px] font-mono text-ink-muted">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>
                  {n.target_url && (
                    <Link
                      href={n.target_url}
                      className="text-xs font-semibold text-emerald-deep hover:underline shrink-0"
                    >
                      Open →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink mb-4">
            Notification Preferences
          </h2>
          <form onSubmit={handleSavePrefs} className="space-y-3 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.email_product_updates}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    email_product_updates: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-emerald-deep"
              />
              Email on new submissions &amp; resubmissions
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.email_comments}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, email_comments: e.target.checked }))
                }
                className="h-4 w-4 accent-emerald-deep"
              />
              Email on new reviews &amp; reports
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.email_launch_updates}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    email_launch_updates: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-emerald-deep"
              />
              Email on ownership claims &amp; launches
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.email_platform_announcements}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    email_platform_announcements: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-emerald-deep"
              />
              Platform digest &amp; system alerts
            </label>
            <Button
              type="submit"
              variant="emerald"
              size="sm"
              disabled={busy}
              className="w-full mt-2"
            >
              Save Preferences
            </Button>
          </form>
        </Card>
      </div>

      {/* Reusable Email Templates */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Mail className="h-4 w-4 text-emerald-deep" />
          <h2 className="font-display text-base font-bold text-ink">
            Automated Email Templates (Resend)
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-2">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTemplate(t)}
                className={
                  editingTemplate?.id === t.id
                    ? "w-full text-left rounded-2xl border border-emerald-border bg-emerald-soft/60 p-3 cursor-pointer"
                    : "w-full text-left rounded-2xl border border-border-subtle bg-canvas p-3 hover:bg-surface-muted cursor-pointer"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    {t.name}
                  </span>
                  <Badge variant={t.is_active ? "emerald" : "default"}>
                    {t.is_active ? "Active" : "Paused"}
                  </Badge>
                </div>
                {t.description && (
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {t.description}
                  </p>
                )}
              </button>
            ))}
          </div>

          {editingTemplate && (
            <form
              onSubmit={handleSaveTemplate}
              className="lg:col-span-2 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Email Subject
                </label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  HTML Body (supports {"{{product_name}}"}, {"{{review_notes}}"},{" "}
                  {"{{product_url}}"})
                </label>
                <textarea
                  value={bodyHtml}
                  onChange={(e) => setBodyHtml(e.target.value)}
                  rows={7}
                  className="w-full rounded-2xl border border-border-subtle bg-canvas p-3.5 font-mono text-xs text-ink"
                  required
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-emerald-deep"
                  />
                  Template enabled for automated emails
                </label>
                <Button type="submit" variant="emerald" size="sm" disabled={busy}>
                  <Save className="h-3.5 w-3.5" />
                  Save Template
                </Button>
              </div>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
