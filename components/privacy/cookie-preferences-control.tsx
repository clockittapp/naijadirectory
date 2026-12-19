"use client";

import { useEffect, useState } from "react";
import {
  CONSENT_CHANGE_EVENT,
  readCookieConsent,
  writeCookieConsent,
  type CookieConsentChoice,
} from "@/lib/privacy/consent";

export function CookiePreferencesControl() {
  const [choice, setChoice] = useState<CookieConsentChoice | null>(null);

  useEffect(() => {
    setChoice(readCookieConsent());
    const onChange = () => setChoice(readCookieConsent());
    window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
  }, []);

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-ink">
            Your Current Analytics Preference
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Status:{" "}
            <strong className="text-ink">
              {choice === "accepted"
                ? "Analytics Accepted"
                : choice === "declined"
                  ? "Optional Analytics Declined"
                  : "Not Set (Optional Analytics Disabled)"}
            </strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => writeCookieConsent("declined")}
            className="rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
          >
            Decline Optional
          </button>
          <button
            type="button"
            onClick={() => writeCookieConsent("accepted")}
            className="rounded-xl bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
          >
            Accept Analytics
          </button>
        </div>
      </div>
    </div>
  );
}
