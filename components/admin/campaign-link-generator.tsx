"use client";

import * as React from "react";
import { Check, Copy, Link2 } from "lucide-react";
import {
  buildCampaignUrl,
  CAMPAIGN_PRESETS,
  type CampaignChannelPreset,
} from "@/lib/analytics/utm";
import { Card, Input } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface CampaignLinkGeneratorProps {
  products: { id: string; name: string; slug: string }[];
  baseUrl: string;
}

const CHANNEL_OPTIONS: { value: CampaignChannelPreset; label: string }[] = [
  ...Object.entries(CAMPAIGN_PRESETS).map(([value, config]) => ({
    value: value as CampaignChannelPreset,
    label: config.label,
  })),
  { value: "custom", label: "Custom Campaign" },
];

export function CampaignLinkGenerator({
  products,
  baseUrl,
}: CampaignLinkGeneratorProps) {
  const [selectedSlug, setSelectedSlug] = React.useState(
    products[0]?.slug ?? ""
  );
  const [preset, setPreset] =
    React.useState<CampaignChannelPreset>("facebook");
  const [campaign, setCampaign] = React.useState("product_launch");
  const [customSource, setCustomSource] = React.useState("partner");
  const [customMedium, setCustomMedium] = React.useState("referral");
  const [copied, setCopied] = React.useState(false);

  const generatedUrl = React.useMemo(() => {
    if (!selectedSlug) return "";
    return buildCampaignUrl({
      productSlug: selectedSlug,
      preset,
      campaign,
      customSource,
      customMedium,
      baseUrl,
    });
  }, [selectedSlug, preset, campaign, customSource, customMedium, baseUrl]);

  const handleCopy = async () => {
    if (!generatedUrl) return;
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Link2 className="h-4 w-4 text-emerald-deep" aria-hidden="true" />
        <h2 className="font-display text-base font-bold text-ink">
          Campaign Link Generator
        </h2>
      </div>
      <p className="text-xs text-ink-muted">
        Generate tracked promotional URLs for social media, newsletters, and
        partner campaigns using the configured site domain ({baseUrl}).
      </p>

      {products.length === 0 ? (
        <p className="text-xs text-ink-muted">
          Publish a product first to generate tracked campaign links.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Product
              </label>
              <select
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Channel
              </label>
              <select
                value={preset}
                onChange={(e) => {
                  const next = e.target.value as CampaignChannelPreset;
                  setPreset(next);
                  if (next !== "custom") {
                    setCampaign(CAMPAIGN_PRESETS[next].defaultCampaign);
                  }
                }}
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
              >
                {CHANNEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Campaign Name
              </label>
              <Input
                value={campaign}
                onChange={(e) => setCampaign(e.target.value)}
                placeholder="product_launch"
              />
            </div>
          </div>

          {preset === "custom" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Custom Source (utm_source)
                </label>
                <Input
                  value={customSource}
                  onChange={(e) => setCustomSource(e.target.value)}
                  placeholder="partner_blog"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Custom Medium (utm_medium)
                </label>
                <Input
                  value={customMedium}
                  onChange={(e) => setCustomMedium(e.target.value)}
                  placeholder="referral"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl border border-emerald-border bg-emerald-soft/45 p-3">
            <code className="flex-1 break-all font-mono text-xs text-ink">
              {generatedUrl}
            </code>
            <Button
              type="button"
              size="sm"
              onClick={handleCopy}
              className="shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy URL
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
