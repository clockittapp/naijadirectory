"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import {
  createFeaturedServerAction,
  removeFeaturedServerAction,
  updateFeaturedOrderServerAction,
} from "@/app/admin/featured/actions";
import type {
  FeaturedPlacementRow,
  PlacementType,
} from "@/modules/admin/featured";

export function FeaturedManagementClient({
  placements,
  publishedProducts,
}: {
  placements: FeaturedPlacementRow[];
  publishedProducts: { id: string; name: string; slug: string }[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);

  const [productId, setProductId] = React.useState(
    publishedProducts[0]?.id ?? ""
  );
  const [placementType, setPlacementType] =
    React.useState<PlacementType>("homepage_featured");
  const [title, setTitle] = React.useState("");
  const [note, setNote] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState(0);
  const [startsAt, setStartsAt] = React.useState(
    new Date().toISOString().slice(0, 16)
  );
  const [endsAt, setEndsAt] = React.useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) {
      toast({
        title: "Select a published product",
        variant: "error",
      });
      return;
    }
    setSaving(true);
    try {
      const res = await createFeaturedServerAction({
        productId,
        placementType,
        title: title || undefined,
        note: note || undefined,
        sortOrder,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Featured placement added", variant: "success" });
        setTitle("");
        setNote("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id: string) => {
    setSaving(true);
    try {
      const res = await removeFeaturedServerAction(id);
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Placement removed", variant: "info" });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: FeaturedPlacementRow) => {
    setSaving(true);
    try {
      const res = await updateFeaturedOrderServerAction({
        placementId: p.id,
        sortOrder: p.sort_order,
        isActive: !p.is_active,
      });
      if (res.ok) {
        toast({
          title: !p.is_active ? "Placement activated" : "Placement paused",
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        {placements.length === 0 ? (
          <Card className="p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No featured placements yet
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Select a published product on the right to schedule a homepage
              feature, Product of the Day, or Weekly Spotlight.
            </p>
          </Card>
        ) : (
          placements.map((item) => (
            <Card
              key={item.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Star className="h-4 w-4 text-emerald-deep shrink-0" />
                  <Link
                    href={`/products/${item.productSlug}`}
                    target="_blank"
                    className="font-display text-base font-bold text-ink hover:text-emerald-deep"
                  >
                    {item.productName}
                  </Link>
                  <Badge variant="emerald" className="capitalize">
                    {item.placement_type.replace(/_/g, " ")}
                  </Badge>
                  <Badge variant={item.is_active ? "outline" : "dark"}>
                    {item.is_active ? "Active" : "Paused"}
                  </Badge>
                </div>
                {item.title && (
                  <p className="text-xs font-semibold text-ink">{item.title}</p>
                )}
                {item.note && (
                  <p className="text-xs text-ink-muted">{item.note}</p>
                )}
                <p className="text-[11px] text-ink-muted">
                  Order #{item.sort_order} · Starts{" "}
                  {new Date(item.starts_at).toLocaleDateString()}
                  {item.ends_at
                    ? ` · Ends ${new Date(item.ends_at).toLocaleDateString()}`
                    : " · No end date"}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleActive(item)}
                  className="rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                >
                  {item.is_active ? "Pause" : "Activate"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleRemove(item.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Add Placement Form */}
      <div>
        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink mb-4">
            Schedule Featured Placement
          </h2>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Published Product
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="h-10 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-xs text-ink"
              >
                {publishedProducts.length === 0 && (
                  <option value="">No published products available</option>
                )}
                {publishedProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Placement Type
              </label>
              <select
                value={placementType}
                onChange={(e) =>
                  setPlacementType(e.target.value as PlacementType)
                }
                className="h-10 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-xs text-ink"
              >
                <option value="homepage_featured">Homepage Featured</option>
                <option value="product_of_the_day">Product of the Day</option>
                <option value="weekly_spotlight">Weekly Spotlight</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Spotlight Title (optional)
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fintech Pick of the Week"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Editorial Note (optional)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Why this product is highlighted..."
                className="w-full rounded-2xl border border-border-subtle bg-surface px-3.5 py-2 text-xs text-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Start Date
                </label>
                <Input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  End Date
                </label>
                <Input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Display Order
              </label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>

            <Button
              type="submit"
              variant="emerald"
              size="sm"
              disabled={saving || publishedProducts.length === 0}
              className="w-full"
            >
              Add Featured Placement
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import {
  createFeaturedServerAction,
  removeFeaturedServerAction,
  updateFeaturedOrderServerAction,
} from "@/app/admin/featured/actions";
import type {
  FeaturedPlacementRow,
  PlacementType,
} from "@/modules/admin/featured";

export function FeaturedManagementClient({
  placements,
  publishedProducts,
}: {
  placements: FeaturedPlacementRow[];
  publishedProducts: { id: string; name: string; slug: string }[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);

  const [productId, setProductId] = React.useState(
    publishedProducts[0]?.id ?? ""
  );
  const [placementType, setPlacementType] =
    React.useState<PlacementType>("homepage_featured");
  const [title, setTitle] = React.useState("");
  const [note, setNote] = React.useState("");
  const [sortOrder, setSortOrder] = React.useState(0);
  const [startsAt, setStartsAt] = React.useState(
    new Date().toISOString().slice(0, 16)
  );
  const [endsAt, setEndsAt] = React.useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) {
      toast({
        title: "Select a published product",
        variant: "error",
      });
      return;
    }
    setSaving(true);
    try {
      const res = await createFeaturedServerAction({
        productId,
        placementType,
        title: title || undefined,
        note: note || undefined,
        sortOrder,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      });
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Featured placement added", variant: "success" });
        setTitle("");
        setNote("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (id: string) => {
    setSaving(true);
    try {
      const res = await removeFeaturedServerAction(id);
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Placement removed", variant: "info" });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: FeaturedPlacementRow) => {
    setSaving(true);
    try {
      const res = await updateFeaturedOrderServerAction({
        placementId: p.id,
        sortOrder: p.sort_order,
        isActive: !p.is_active,
      });
      if (res.ok) {
        toast({
          title: !p.is_active ? "Placement activated" : "Placement paused",
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        {placements.length === 0 ? (
          <Card className="p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No featured placements yet
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Select a published product on the right to schedule a homepage
              feature, Product of the Day, or Weekly Spotlight.
            </p>
          </Card>
        ) : (
          placements.map((item) => (
            <Card
              key={item.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-deep shrink-0" />
                  <Link
                    href={`/products/${item.productSlug}`}
                    target="_blank"
                    className="font-display text-base font-bold text-ink hover:text-emerald-deep"
                  >
                    {item.productName}
                  </Link>
                  <Badge variant="emerald" className="capitalize">
                    {item.placement_type.replace(/_/g, " ")}
                  </Badge>
                  <Badge variant={item.is_active ? "outline" : "dark"}>
                    {item.is_active ? "Active" : "Paused"}
                  </Badge>
                </div>
                {item.title && (
                  <p className="text-xs font-semibold text-ink">{item.title}</p>
                )}
                {item.note && (
                  <p className="text-xs text-ink-muted">{item.note}</p>
                )}
                <p className="text-[11px] text-ink-muted">
                  Order #{item.sort_order} · Starts{" "}
                  {new Date(item.starts_at).toLocaleDateString()}
                  {item.ends_at
                    ? ` · Ends ${new Date(item.ends_at).toLocaleDateString()}`
                    : " · No end date"}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleActive(item)}
                  className="rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                >
                  {item.is_active ? "Pause" : "Activate"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleRemove(item.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </Card>
          ))
        )}
      </div>

      <div>
        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink mb-4">
            Schedule Featured Placement
          </h2>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Published Product
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="h-10 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-xs text-ink"
              >
                {publishedProducts.length === 0 && (
                  <option value="">No published products available</option>
                )}
                {publishedProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Placement Type
              </label>
              <select
                value={placementType}
                onChange={(e) =>
                  setPlacementType(e.target.value as PlacementType)
                }
                className="h-10 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-xs text-ink"
              >
                <option value="homepage_featured">Homepage Featured</option>
                <option value="product_of_the_day">Product of the Day</option>
                <option value="weekly_spotlight">Weekly Spotlight</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Spotlight Title (optional)
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fintech Pick of the Week"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Editorial Note (optional)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Why this product is highlighted..."
                className="w-full rounded-2xl border border-border-subtle bg-surface px-3.5 py-2 text-xs text-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Start Date
                </label>
                <Input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  End Date
                </label>
                <Input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Display Order
              </label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>

            <Button
              type="submit"
              variant="emerald"
              size="sm"
              disabled={saving || publishedProducts.length === 0}
              className="w-full"
            >
              Add Featured Placement
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
