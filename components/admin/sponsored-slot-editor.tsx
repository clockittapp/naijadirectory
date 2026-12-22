"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Megaphone, Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import { saveSponsoredSlotServerAction } from "@/app/admin/featured/actions";
import type { SponsoredSlotData } from "@/modules/sponsored/service";

export function SponsoredSlotEditor({
  initialSlot,
}: {
  initialSlot: SponsoredSlotData;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [slot, setSlot] = React.useState<SponsoredSlotData>(initialSlot);
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveSponsoredSlotServerAction(slot);
      if (!res.ok) {
        toast({
          title: "Could not save sponsored placement",
          description: res.error,
          variant: "error",
        });
        return;
      }
      toast({
        title: "Sponsored placement saved",
        description: slot.isActive
          ? "Live on the homepage under Trending Products."
          : "Hidden from the homepage.",
        variant: "success",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep border border-emerald-border">
            <Megaphone className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Homepage Sponsored Placement
            </h2>
            <p className="text-xs text-ink-muted">
              Appears right below Trending Products on the homepage.
            </p>
          </div>
        </div>
        <Badge variant={slot.isActive ? "emerald" : "default"}>
          {slot.isActive ? "Live" : "Hidden"}
        </Badge>
      </div>

      {/* Live Preview */}
      <div className="rounded-2xl border border-emerald-border bg-emerald-soft/45 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <Image
            src={slot.logoUrl || "/images/sponsored/lodgehere-logo.png"}
            alt={`${slot.title} logo preview`}
            width={48}
            height={48}
            unoptimized
            className="h-12 w-12 shrink-0 rounded-xl border border-emerald-border bg-surface object-cover"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-emerald-border bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-deep">
                {slot.badgeText || "Sponsored"}
              </span>
              {slot.labelText && (
                <span className="text-[11px] font-medium text-ink-muted">
                  {slot.labelText}
                </span>
              )}
            </div>
            <p className="mt-1 font-display text-sm font-bold text-ink leading-snug">
              {slot.title || "Sponsored product title"}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
              {slot.description || "Short description of the promoted product."}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white">
          {slot.ctaLabel || "Learn more"}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Badge Text
            </label>
            <Input
              value={slot.badgeText}
              onChange={(e) => setSlot({ ...slot, badgeText: e.target.value })}
              placeholder="Sponsored"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Secondary Label
            </label>
            <Input
              value={slot.labelText}
              onChange={(e) => setSlot({ ...slot, labelText: e.target.value })}
              placeholder="Featured Product"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              Headline
            </label>
            <Input
              value={slot.title}
              onChange={(e) => setSlot({ ...slot, title: e.target.value })}
              placeholder="Product Name — Short Tagline"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              Description
            </label>
            <textarea
              value={slot.description}
              onChange={(e) =>
                setSlot({ ...slot, description: e.target.value })
              }
              rows={2}
              placeholder="Brief summary of the promoted product..."
              className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-deep focus:outline-none"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              Logo URL
            </label>
            <Input
              value={slot.logoUrl}
              onChange={(e) => setSlot({ ...slot, logoUrl: e.target.value })}
              placeholder="/images/sponsored/lodgehere-logo.png or https://..."
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Button Label
            </label>
            <Input
              value={slot.ctaLabel}
              onChange={(e) => setSlot({ ...slot, ctaLabel: e.target.value })}
              placeholder="Visit LodgeHere"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Destination URL
            </label>
            <Input
              value={slot.ctaUrl}
              onChange={(e) => setSlot({ ...slot, ctaUrl: e.target.value })}
              placeholder="https://www.lodgehere.com.ng/"
              required
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
          <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={slot.isActive}
              onChange={(e) => setSlot({ ...slot, isActive: e.target.checked })}
              className="h-4 w-4 accent-emerald-deep"
            />
            Show sponsored placement on homepage
          </label>

          <Button type="submit" disabled={saving}>
            <Save className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            {saving ? "Saving..." : "Save Placement"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
