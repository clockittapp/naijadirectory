"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ANALYTICS_DISTINCT_ID_KEY,
  ANALYTICS_SESSION_ID_KEY,
  CONSENT_CHANGE_EVENT,
  hasAnalyticsConsent,
} from "@/lib/privacy/consent";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AnalyticsCaptureInput } from "@/lib/validation/analytics";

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
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;

  try {
    const distinctId = getOrCreateStorageId(
      window.localStorage,
      ANALYTICS_DISTINCT_ID_KEY
    );
    const sessionId = getOrCreateStorageId(
      window.sessionStorage,
      ANALYTICS_SESSION_ID_KEY
    );
    const rawReferrer = document.referrer;
    let externalReferrer: string | undefined;
    if (rawReferrer) {
      try {
        const refUrl = new URL(rawReferrer);
        if (refUrl.origin !== window.location.origin) {
          externalReferrer = rawReferrer;
        }
      } catch {
        externalReferrer = undefined;
      }
    }

    const payload: AnalyticsCaptureInput = {
      eventName,
      distinctId,
      sessionId,
      path: options.path ?? `${window.location.pathname}${window.location.search}`,
      referrer: options.referrer ?? externalReferrer,
      properties: options.properties ?? {},
      userProperties: {},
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
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    setConsented(hasAnalyticsConsent());
    const onConsentChange = () => setConsented(hasAnalyticsConsent());
    window.addEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
  }, []);

  useEffect(() => {
    if (!consented) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/auth")) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active || !data.user || identifiedRef.current === data.user.id) return;
        identifiedRef.current = data.user.id;
        // Minimize collected data: never attach email or PII to analytics events.
        trackAnalyticsEvent("$identify");
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [consented, pathname]);

  useEffect(() => {
    if (!consented) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/auth")) return;
    const query = searchParams.toString();
    const fullPath = query ? `${pathname}?${query}` : pathname;
    trackAnalyticsEvent("$pageview", { path: fullPath });
  }, [consented, pathname, searchParams]);

  return null;
}
