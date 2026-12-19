"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AnalyticsCaptureInput } from "@/lib/validation/analytics";

const DISTINCT_ID_KEY = "nd_analytics_distinct_id";
const SESSION_ID_KEY = "nd_analytics_session_id";

function getOrCreateStorageId(storage: Storage, key: string): string {
  const existing = storage.getItem(key);
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  storage.setItem(key, generated);
  return generated;
}

export function trackAnalyticsEvent(
  eventName: string,
  options: Omit<Partial<AnalyticsCaptureInput>, "eventName" | "distinctId"> = {}
): void {
  if (typeof window === "undefined") return;

  try {
    const distinctId = getOrCreateStorageId(window.localStorage, DISTINCT_ID_KEY);
    const sessionId = getOrCreateStorageId(window.sessionStorage, SESSION_ID_KEY);
    const payload: AnalyticsCaptureInput = {
      eventName,
      distinctId,
      sessionId,
      path: options.path ?? `${window.location.pathname}${window.location.search}`,
      referrer: options.referrer ?? (document.referrer || undefined),
      properties: options.properties ?? {},
      userProperties: options.userProperties ?? {},
      source: "web",
      productId: options.productId,
      productEventType: options.productEventType,
    };

    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/capture", blob)) {
        return;
      }
    }

    void fetch("/api/analytics/capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // Never let analytics errors affect user interactions.
  }
}

export function AnalyticsProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const identifiedRef = useRef<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active || !data.user || identifiedRef.current === data.user.id) return;
        identifiedRef.current = data.user.id;
        trackAnalyticsEvent("$identify", {
          userProperties: {
            email: data.user.email ?? undefined,
          },
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const query = searchParams.toString();
    const fullPath = query ? `${pathname}?${query}` : pathname;
    trackAnalyticsEvent("$pageview", { path: fullPath });
  }, [pathname, searchParams]);

  return null;
}
