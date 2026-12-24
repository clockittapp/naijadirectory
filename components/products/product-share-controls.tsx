"use client";

import * as React from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { sendProductEvent } from "@/lib/analytics/client-attribution";

interface ProductShareControlsProps {
  productId: string;
  productSlug: string;
  productName: string;
  canonicalUrl: string;
}

export function ProductShareControls({
  productId,
  productSlug,
  productName,
  canonicalUrl,
}: ProductShareControlsProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopied(true);
      sendProductEvent({
        productId,
        productSlug,
        eventType: "copy_link",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard failures
    }
  };

  const handleShare = async () => {
    sendProductEvent({
      productId,
      productSlug,
      eventType: "social_share",
      channel: typeof navigator.share === "function" ? "native" : "x",
    });

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${productName} on NaijaLaunches`,
          url: canonicalUrl,
        });
        return;
      } catch {
        // user cancelled share sheet
        return;
      }
    }

    const shareUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
      `Check out ${productName} on NaijaLaunches`
    )}&url=${encodeURIComponent(canonicalUrl)}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
        aria-label="Copy product link"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-deep" aria-hidden="true" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy link
          </>
        )}
      </button>
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
        aria-label={`Share ${productName}`}
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        Share
      </button>
    </div>
  );
}
