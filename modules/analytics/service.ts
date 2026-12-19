import { getPostHogEnv, getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AnalyticsCaptureInput } from "@/lib/validation/analytics";

export interface CaptureAnalyticsResult {
  storedInSupabase: boolean;
  storedProductEvent: boolean;
  forwardedToPostHog: boolean;
}

export interface CaptureAnalyticsOptions {
  profileId?: string | null;
}

async function forwardToPostHog(
  input: AnalyticsCaptureInput,
  profileId?: string | null
): Promise<boolean> {
  const posthog = getPostHogEnv();
  if (!posthog || input.source === "posthog_webhook") {
    return false;
  }

  try {
    const response = await fetch(`${posthog.host}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: posthog.key,
        event: input.eventName,
        distinct_id: profileId ?? input.distinctId,
        properties: {
          ...input.properties,
          $current_url: input.path,
          $referrer: input.referrer,
          $session_id: input.sessionId,
          ...(Object.keys(input.userProperties).length > 0 ? { $set: input.userProperties } : {}),
        },
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function captureAnalyticsEvent(
  input: AnalyticsCaptureInput,
  options: CaptureAnalyticsOptions = {}
): Promise<CaptureAnalyticsResult> {
  const result: CaptureAnalyticsResult = {
    storedInSupabase: false,
    storedProductEvent: false,
    forwardedToPostHog: false,
  };

  const supabaseEnv = getPublicSupabaseEnv();
  if (supabaseEnv && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createSupabaseAdminClient();
      const { error } = await admin.from("analytics_events").insert({
        event_name: input.eventName,
        distinct_id: input.distinctId,
        profile_id: options.profileId ?? null,
        session_id: input.sessionId ?? null,
        path: input.path ?? null,
        referrer: input.referrer ?? null,
        properties: input.properties,
        user_properties: input.userProperties,
        source: input.source,
      });

      if (!error) {
        result.storedInSupabase = true;
      }

      if (input.productId && input.productEventType) {
        const { error: productEventError } = await admin.from("product_events").insert({
          product_id: input.productId,
          event_type: input.productEventType,
          visitor_key: options.profileId ?? input.distinctId,
          referrer: input.referrer ?? null,
          metadata: {
            ...input.properties,
            session_id: input.sessionId ?? null,
          },
        });
        if (!productEventError) {
          result.storedProductEvent = true;
        }
      }
    } catch {
      // Analytics failures should never break application requests.
    }
  }

  result.forwardedToPostHog = await forwardToPostHog(input, options.profileId);
  return result;
}
