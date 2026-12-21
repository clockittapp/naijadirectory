"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import { updateAdminProductAction } from "@/app/admin/products/actions";
import type {
  AvailabilityStatus,
  NigerianConnectionType,
  PricingModel,
  VerificationStatus,
} from "@/types/domain";

interface ProductEditorFormProps {
  product: Record<string, unknown>;
  allCategories: { id: string; name: string; slug: string }[];
  allTags: { id: string; name: string; slug: string }[];
  selectedTagIds: string[];
  selectedSecondaryCategoryIds: string[];
}

export function ProductEditorForm({
  product,
  allCategories,
  allTags,
  selectedTagIds,
  selectedSecondaryCategoryIds,
}: ProductEditorFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState(String(product.name ?? ""));
  const [tagline, setTagline] = React.useState(String(product.tagline ?? ""));
  const [shortDescription, setShortDescription] = React.useState(
    String(product.short_description ?? "")
  );
  const [fullDescription, setFullDescription] = React.useState(
    String(product.full_description ?? "")
  );
  const [websiteUrl, setWebsiteUrl] = React.useState(
    String(product.website_url ?? "")
  );
  const [logoUrl, setLogoUrl] = React.useState(String(product.logo_url ?? ""));
  const [primaryCategoryId, setPrimaryCategoryId] = React.useState(
    String(product.primary_category_id ?? "")
  );
  const [secondaryCategories, setSecondaryCategories] = React.useState<string[]>(
    selectedSecondaryCategoryIds
  );
  const [tagIds, setTagIds] = React.useState<string[]>(selectedTagIds);
  const [pricingModel, setPricingModel] = React.useState<PricingModel>(
    (product.pricing_model as PricingModel) ?? "freemium"
  );
  const [availabilityStatus, setAvailabilityStatus] =
    React.useState<AvailabilityStatus>(
      (product.availability_status as AvailabilityStatus) ?? "live"
    );
  const [nigerianConnectionType, setNigerianConnectionType] =
    React.useState<NigerianConnectionType>(
      (product.nigerian_connection_type as NigerianConnectionType) ??
        "nigerian_built"
    );
  const [nigerianConnectionDescription, setNigerianConnectionDescription] =
    React.useState(String(product.nigerian_connection_description ?? ""));
  const [seoTitle, setSeoTitle] = React.useState(
    String(product.seo_title ?? "")
  );
  const [seoDescription, setSeoDescription] = React.useState(
    String(product.seo_description ?? "")
  );
  const [verificationStatus, setVerificationStatus] =
    React.useState<VerificationStatus>(
      (product.verification_status as VerificationStatus) ?? "unverified"
    );
  const [isFeatured, setIsFeatured] = React.useState(
    Boolean(product.is_featured)
  );

  const toggleItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateAdminProductAction({
        productId: String(product.id),
        name,
        tagline,
        shortDescription,
        fullDescription,
        websiteUrl,
        logoUrl: logoUrl || undefined,
        primaryCategoryId,
        secondaryCategoryIds: secondaryCategories,
        tagIds,
        pricingModel,
        availabilityStatus,
        nigerianConnectionType,
        nigerianConnectionDescription,
        platforms: Array.isArray(product.platforms)
          ? (product.platforms as string[])
          : ["web"],
        seoTitle: seoTitle || undefined,
        seoDescription: seoDescription || undefined,
        isFeatured,
        verificationStatus,
      });

      if (!res.ok) {
        toast({
          title: "Save failed",
          description: res.error,
          variant: "error",
        });
      } else {
        toast({
          title: "Product updated",
          description: "Changes are now reflected on the public directory.",
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-ink">
          Core Product Information
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Product Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Website URL
            </label>
            <Input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Tagline
            </label>
            <Input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Logo URL
            </label>
            <Input
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Short Description
          </label>
          <textarea
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            rows={2}
            className="w-full rounded-2xl border border-border-subtle bg-surface px-4 py-2.5 text-sm text-ink"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Full Description
          </label>
          <textarea
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            rows={5}
            className="w-full rounded-2xl border border-border-subtle bg-surface px-4 py-2.5 text-sm text-ink"
            required
          />
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-ink">
          Categories, Tags &amp; Pricing
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Primary Category
            </label>
            <select
              value={primaryCategoryId}
              onChange={(e) => setPrimaryCategoryId(e.target.value)}
              className="h-11 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              {allCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Pricing Model
            </label>
            <select
              value={pricingModel}
              onChange={(e) => setPricingModel(e.target.value as PricingModel)}
              className="h-11 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              <option value="free">Free</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
              <option value="open_source">Open Source</option>
              <option value="contact">Contact Sales</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Availability
            </label>
            <select
              value={availabilityStatus}
              onChange={(e) =>
                setAvailabilityStatus(e.target.value as AvailabilityStatus)
              }
              className="h-11 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              <option value="live">Live</option>
              <option value="beta">Beta</option>
              <option value="waitlist">Waitlist</option>
              <option value="coming_soon">Coming Soon</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-2">
            Secondary Categories
          </label>
          <div className="flex flex-wrap gap-2">
            {allCategories
              .filter((c) => c.id !== primaryCategoryId)
              .map((cat) => {
                const active = secondaryCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      toggleItem(secondaryCategories, setSecondaryCategories, cat.id)
                    }
                    className={
                      active
                        ? "rounded-full bg-emerald-deep px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                        : "rounded-full border border-border-subtle bg-canvas px-3 py-1 text-xs text-ink-muted hover:text-ink cursor-pointer"
                    }
                  >
                    {cat.name}
                  </button>
                );
              })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-2">
            Tags
          </label>
          <div className="flex flex-wrap gap-2">
            {allTags.map((tag) => {
              const active = tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleItem(tagIds, setTagIds, tag.id)}
                  className={
                    active
                      ? "rounded-full bg-obsidian px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                      : "rounded-full border border-border-subtle bg-canvas px-3 py-1 text-xs text-ink-muted hover:text-ink cursor-pointer"
                  }
                >
                  #{tag.name}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-ink">
          Verification, Featuring &amp; SEO
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Nigerian Connection
            </label>
            <select
              value={nigerianConnectionType}
              onChange={(e) =>
                setNigerianConnectionType(
                  e.target.value as NigerianConnectionType
                )
              }
              className="h-11 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              <option value="nigerian_founded">Nigerian Founded</option>
              <option value="nigerian_built">Nigerian Built</option>
              <option value="nigerian_origin">Nigerian Origin</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Verification Status
            </label>
            <select
              value={verificationStatus}
              onChange={(e) =>
                setVerificationStatus(e.target.value as VerificationStatus)
              }
              className="h-11 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-sm text-ink"
            >
              <option value="unverified">Unverified</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Nigerian Connection Explanation
          </label>
          <textarea
            value={nigerianConnectionDescription}
            onChange={(e) => setNigerianConnectionDescription(e.target.value)}
            rows={2}
            className="w-full rounded-2xl border border-border-subtle bg-surface px-4 py-2.5 text-sm text-ink"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              SEO Meta Title
            </label>
            <Input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Custom SEO title..."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              SEO Meta Description
            </label>
            <Input
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="Custom SEO description..."
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs font-semibold text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            className="h-4 w-4 rounded accent-emerald-deep"
          />
          Featured on Directory Homepage
        </label>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" variant="emerald" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving Changes..." : "Save Product Changes"}
        </Button>
      </div>
    </form>
  );
}
