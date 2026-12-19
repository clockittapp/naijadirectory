"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CONSENT_CHANGE_EVENT,
  readCookieConsent,
  writeCookieConsent,
} from "@/lib/privacy/consent";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(readCookieConsent() === null);
    const onChange = () => setVisible(readCookieConsent() === null);
    window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        writeCookieConsent("declined");
        setVisible(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible]);

  if (!visible) return null;

  const handleChoice = (choice: "accepted" | "declined") => {
    writeCookieConsent(choice);
    setVisible(false);
  };

  return (
    <aside
      role="dialog"
      aria-label="Cookie consent"
      aria-describedby="cookie-consent-description"
      className="fixed bottom-20 md:bottom-4 inset-x-4 z-50 mx-auto max-w-3xl rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 shadow-lg"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-sm font-bold text-ink">
            Cookie &amp; Analytics Preferences
          </h2>
          <p
            id="cookie-consent-description"
            className="text-xs text-ink-muted leading-relaxed"
          >
            We use essential cookies to keep you signed in and remember this
            choice. Optional analytics cookies help us understand page visits
            and are only enabled if you accept. Read our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-emerald-deep underline hover:text-emerald-forest"
            >
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link
              href="/cookies"
              className="font-semibold text-emerald-deep underline hover:text-emerald-forest"
            >
              Cookie Policy
            </Link>
            .
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleChoice("declined")}
            className="rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
          >
            Decline Optional
          </button>
          <button
            type="button"
            onClick={() => handleChoice("accepted")}
            className="rounded-xl bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
          >
            Accept Analytics
          </button>
        </div>
      </div>
    </aside>
  );
}
