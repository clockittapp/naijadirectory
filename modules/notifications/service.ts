import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  target_url: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPreferences {
  email_product_updates: boolean;
  email_comments: boolean;
  email_launch_updates: boolean;
  email_platform_announcements: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  email_product_updates: true,
  email_comments: true,
  email_launch_updates: true,
  email_platform_announcements: false,
};

export async function getUserNotifications(
  userId: string
): Promise<NotificationItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, body, target_url, read_at, created_at")
    .eq("profile_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []) as NotificationItem[];
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("profile_id", userId);

  return !error;
}

export async function getNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return DEFAULT_NOTIFICATION_PREFERENCES;

  const { data } = await supabase
    .from("notification_preferences")
    .select(
      "email_product_updates, email_comments, email_launch_updates, email_platform_announcements"
    )
    .eq("profile_id", userId)
    .maybeSingle();

  if (!data) return DEFAULT_NOTIFICATION_PREFERENCES;
  return data as NotificationPreferences;
}

export async function updateNotificationPreferences(
  userId: string,
  prefs: NotificationPreferences
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const { error } = await supabase.from("notification_preferences").upsert({
    profile_id: userId,
    ...prefs,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
