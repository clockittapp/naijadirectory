export type CookieConsentChoice = "accepted" | "declined";

export const COOKIE_CONSENT_KEY = "nd_cookie_consent";
export const CONSENT_CHANGE_EVENT = "nd:cookie-consent-changed";
export const ANALYTICS_DISTINCT_ID_KEY = "nd_analytics_distinct_id";
export const ANALYTICS_SESSION_ID_KEY = "nd_analytics_session_id";

export function readCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(COOKIE_CONSENT_KEY);
  if (value === "accepted" || value === "declined") {
    return value;
  }
  return null;
}

export function hasAnalyticsConsent(): boolean {
  return readCookieConsent() === "accepted";
}

export function writeCookieConsent(choice: CookieConsentChoice): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COOKIE_CONSENT_KEY, choice);
  if (choice === "declined") {
    window.localStorage.removeItem(ANALYTICS_DISTINCT_ID_KEY);
    window.sessionStorage.removeItem(ANALYTICS_SESSION_ID_KEY);
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: choice }));
}
