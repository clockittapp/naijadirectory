"use client";

import * as React from "react";
import { Check, Copy, Share2 } from "lucide-react";

interface ShareArticleBarProps {
  title: string;
  url: string;
}

export function ShareArticleBar({ title, url }: ShareArticleBarProps) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const shareLinks = [
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
    },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface px-4 py-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-ink">
        <Share2 className="h-4 w-4 text-emerald-deep" aria-hidden="true" />
        <span>Share this article</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {shareLinks.map((item) => (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-full border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-emerald-deep/40 hover:bg-emerald-soft/60 hover:text-emerald-deep transition-colors"
          >
            {item.label}
          </a>
        ))}

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-border bg-emerald-soft px-3 py-1.5 text-xs font-semibold text-emerald-deep hover:bg-emerald-soft/80 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy link
            </>
          )}
        </button>
      </div>
    </div>
  );
}
