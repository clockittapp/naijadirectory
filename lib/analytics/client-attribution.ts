"use client";

const VISITOR_COOKIE = "nl_vid";
const ATTR_COOKIE = "nl_attr";
const SESSION_KEY = "nl_sid";
const ATTR_STORAGE_KEY = "nl_attr_v1";
const UNIQUE_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface StoredAttribution {
  source?: string;
  medium?: string;
  campaign?: string;
  referrer?: string;
  landingPath?: string;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return trimmed.slice(name.length + 1);
    }
  }
  return null;
}

function writeCookie(name: string, value: string, maxAgeSeconds?: number) {
  if (typeof document === "undefined") return;
  const maxAge = maxAgeSeconds ? `; Max-Age=${maxAgeSeconds}` : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; SameSite=Lax${maxAge}`;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateVisitorId(): string {
  const fromCookie = readCookie(VISITOR_COOKIE);
  if (fromCookie) {
    try {
      const decoded = decodeURIComponent(fromCookie);
      if (/^[a-zA-Z0-9_-]{8,80}$/.test(decoded)) return decoded;
    } catch {
      // regenerate
    }
  }

  let vid: string | null = null;
  try {
    vid = window.localStorage.getItem(VISITOR_COOKIE);
  } catch {
    vid = null;
  }

  if (!vid || !/^[a-zA-Z0-9_-]{8,80}$/.test(vid)) {
    vid = generateId();
  }

  try {
    window.localStorage.setItem(VISITOR_COOKIE, vid);
  } catch {
    // ignore storage errors
  }
  writeCookie(VISITOR_COOKIE, vid, 60 * 60 * 24 * 365);
  return vid;
}

export function getOrCreateSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const next = generateId();
    window.sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return generateId();
  }
}

/**
 * Captures initial campaign attribution on landing and preserves it for the session.
 * Never overwrites a known campaign with internal navigation.
 */
export function captureAndGetAttribution(): StoredAttribution {
  if (typeof window === "undefined") return {};

  let existing: StoredAttribution = {};
  try {
    const raw = window.sessionStorage.getItem(ATTR_STORAGE_KEY);
    if (raw) {
      existing = JSON.parse(raw) as StoredAttribution;
    }
  } catch {
    existing = {};
  }

  const params = new URLSearchParams(window.location.search);
  const urlSource = params.get("utm_source")?.trim() || undefined;
  const urlMedium = params.get("utm_medium")?.trim() || undefined;
  const urlCampaign = params.get("utm_campaign")?.trim() || undefined;

  let externalReferrer: string | undefined;
  if (document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin !== window.location.origin) {
        externalReferrer = document.referrer;
      }
    } catch {
      externalReferrer = undefined;
    }
  }

  let next: StoredAttribution = existing;
  if (urlSource || urlMedium || urlCampaign) {
    // Explicit incoming campaign overrides prior direct/unknown session
    next = {
      source: urlSource,
      medium: urlMedium,
      campaign: urlCampaign,
      referrer: externalReferrer ?? existing.referrer,
      landingPath: `${window.location.pathname}${window.location.search}`,
    };
  } else if (!existing.source && !existing.referrer && externalReferrer) {
    next = {
      referrer: externalReferrer,
      landingPath: window.location.pathname,
    };
  } else if (!existing.landingPath) {
    next = {
      ...existing,
      landingPath: window.location.pathname,
    };
  }

  try {
    window.sessionStorage.setItem(ATTR_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  writeCookie(ATTR_COOKIE, JSON.stringify(next));
  return next;
}

export function shouldRecordUniqueView(productId: string): boolean {
  try {
    const key = `nl_uv_${productId}`;
    const lastSeenRaw = window.localStorage.getItem(key);
    const now = Date.now();
    if (lastSeenRaw) {
      const lastSeen = Number(lastSeenRaw);
      if (!Number.isNaN(lastSeen) && now - lastSeen < UNIQUE_WINDOW_MS) {
        return false;
      }
    }
    window.localStorage.setItem(key, String(now));
    return true;
  } catch {
    return true;
  }
}

export interface ProductTrackingPayload {
  productId: string;
  productSlug?: string;
  eventType:
    | "product_view"
    | "product_unique_view"
    | "website_click"
    | "social_share"
    | "copy_link";
  channel?: string;
}

export function sendProductEvent(payload: ProductTrackingPayload): void {
  if (typeof window === "undefined") return;
  try {
    const visitorId = getOrCreateVisitorId();
    const sessionId = getOrCreateSessionId();
    const attribution = captureAndGetAttribution();

    const body = JSON.stringify({
      productId: payload.productId,
      productSlug: payload.productSlug,
      eventType: payload.eventType,
      visitorId,
      sessionId,
      referrer: attribution.referrer ?? null,
      utmSource: attribution.source ?? null,
      utmMedium: attribution.medium ?? null,
      utmCampaign: attribution.campaign ?? null,
      landingPath: attribution.landingPath ?? window.location.pathname,
      channel: payload.channel,
    });

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/events/product", blob)) {
        return;
      }
    }

    void fetch("/api/events/product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // Never interrupt the visitor experience if analytics fails.
  }
}
