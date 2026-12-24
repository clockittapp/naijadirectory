"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

interface CopyBlockProps {
  label: string;
  value: string;
  multiline?: boolean;
}

export function CopyBlock({ label, value, multiline = false }: CopyBlockProps) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-canvas px-3.5 py-2">
        <span className="text-xs font-medium text-ink-muted">{label}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-emerald-deep/40 hover:text-emerald-deep transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-deep/40"
          aria-label={`Copy ${label}`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-deep" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      {multiline ? (
        <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-ink">
          <code>{value}</code>
        </pre>
      ) : (
        <div className="overflow-x-auto px-3.5 py-2.5 font-mono text-xs text-ink">
          <code>{value}</code>
        </div>
      )}
    </div>
  );
}
