"use client";

import { ArrowUpRight } from "lucide-react";

interface OutboundVisitButtonProps {
  productId: string;
  websiteUrl: string;
  productName: string;
}

export function OutboundVisitButton({
  productId,
  websiteUrl,
  productName,
}: OutboundVisitButtonProps) {
  function handleTrackOutbound() {
    try {
      const payload = JSON.stringify({
        productId,
        referrer: typeof document !== "undefined" ? document.referrer : "",
      });
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/events/outbound", blob);
      } else {
        void fetch("/api/events/outbound", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        });
      }
    } catch {
      // Never block outbound navigation if analytics fails
    }
  }

  return (
    <a
      href={websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleTrackOutbound}
      aria-label={`Visit ${productName} website`}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-obsidian px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-deep transition-colors shadow-xs"
    >
      Visit Website
      <ArrowUpRight className="h-4 w-4" />
    </a>
  );
}
