"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useToast } from "@/components/admin/toast";
import { saveSponsoredSlotsServerAction } from "@/app/admin/featured/actions";
import type { SponsoredSlotItem } from "@/modules/sponsored/service";

function createEmptyPlacement(): SponsoredSlotItem {
  return {
    id: `sponsored-${Date.now().toString(36)}`,
    badgeText: "Sponsored",
    labelText: "Featured Product",
    title: "",
    description: "",
    logoUrl: "/images/sponsored/lodgehere-logo.png",
    ctaLabel: "Visit Site",
    ctaUrl: "https://",
    isActive: true,
  };
}

export function SponsoredSlotEditor({
  initialSlots,
}: {
  initialSlots: SponsoredSlotItem[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [slots, setSlots] = React.useState<SponsoredSlotItem[]>(initialSlots);
  const [editing, setEditing] = React.useState<SponsoredSlotItem | null>(null);
  const [isNew, setIsNew] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] =
    React.useState<SponsoredSlotItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    setSlots(initialSlots);
  }, [initialSlots]);

  const persistSlots = async (
    nextSlots: SponsoredSlotItem[],
    successTitle: string,
    successDescription?: string
  ) => {
    const res = await saveSponsoredSlotsServerAction(nextSlots);
    if (!res.ok) {
      toast({
        title: "Could not save sponsored placements",
        description: res.error,
        variant: "error",
      });
      return false;
    }
    setSlots(nextSlots);
    toast({
      title: successTitle,
      description: successDescription,
      variant: "success",
    });
    router.refresh();
    return true;
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const nextSlots = isNew
        ? [...slots, editing]
        : slots.map((item) => (item.id === editing.id ? editing : item));

      const ok = await persistSlots(
        nextSlots,
        isNew ? "Sponsored placement added" : "Sponsored placement updated",
        editing.isActive
          ? "Live on the homepage under Trending Products."
          : "Saved as hidden."
      );
      if (ok) {
        setEditing(null);
        setIsNew(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (target: SponsoredSlotItem) => {
    const nextSlots = slots.map((item) =>
      item.id === target.id ? { ...item, isActive: !item.isActive } : item
    );
    await persistSlots(
      nextSlots,
      !target.isActive ? "Placement is now live" : "Placement hidden"
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const nextSlots = slots.filter((item) => item.id !== deleteTarget.id);
      const ok = await persistSlots(
        nextSlots,
        "Sponsored placement removed",
        nextSlots.length === 0
          ? "The sponsored section is now hidden on the homepage."
          : undefined
      );
      if (ok) {
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  if (editing) {
    return (
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditing(null);
              setIsNew(false);
            }}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to placements
          </Button>
          <Badge variant={editing.isActive ? "emerald" : "default"}>
            {editing.isActive ? "Live" : "Hidden"}
          </Badge>
        </div>

        {/* Live Preview */}
        <div className="rounded-2xl border border-emerald-border bg-emerald-soft/45 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <Image
              src={editing.logoUrl || "/images/sponsored/lodgehere-logo.png"}
              alt={`${editing.title || "Sponsored"} logo preview`}
              width={48}
              height={48}
              unoptimized
              className="h-12 w-12 shrink-0 rounded-xl border border-emerald-border bg-surface object-cover"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-emerald-border bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-deep">
                  {editing.badgeText || "Sponsored"}
                </span>
                {editing.labelText && (
                  <span className="text-[11px] font-medium text-ink-muted">
                    {editing.labelText}
                  </span>
                )}
              </div>
              <p className="mt-1 font-display text-sm font-bold text-ink leading-snug">
                {editing.title || "Sponsored product title"}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
                {editing.description ||
                  "Short description of the promoted product."}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white">
            {editing.ctaLabel || "Learn more"}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>

        <form onSubmit={handleSaveForm} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Badge Text
              </label>
              <Input
                value={editing.badgeText}
                onChange={(e) =>
                  setEditing({ ...editing, badgeText: e.target.value })
                }
                placeholder="Sponsored"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Secondary Label
              </label>
              <Input
                value={editing.labelText}
                onChange={(e) =>
                  setEditing({ ...editing, labelText: e.target.value })
                }
                placeholder="Featured Product"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                Headline
              </label>
              <Input
                value={editing.title}
                onChange={(e) =>
                  setEditing({ ...editing, title: e.target.value })
                }
                placeholder="Product Name — Short Tagline"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink mb-1">
                Description
              </label>
              <textarea
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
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
                value={editing.logoUrl}
                onChange={(e) =>
                  setEditing({ ...editing, logoUrl: e.target.value })
                }
                placeholder="/images/sponsored/lodgehere-logo.png or https://..."
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Button Label
              </label>
              <Input
                value={editing.ctaLabel}
                onChange={(e) =>
                  setEditing({ ...editing, ctaLabel: e.target.value })
                }
                placeholder="Visit LodgeHere"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Destination URL
              </label>
              <Input
                value={editing.ctaUrl}
                onChange={(e) =>
                  setEditing({ ...editing, ctaUrl: e.target.value })
                }
                placeholder="https://www.lodgehere.com.ng/"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) =>
                  setEditing({ ...editing, isActive: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-deep"
              />
              Show sponsored placement on homepage
            </label>

            <Button type="submit" disabled={saving}>
              <Save className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              {saving
                ? "Saving..."
                : isNew
                  ? "Add Placement"
                  : "Save Changes"}
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep border border-emerald-border">
            <Megaphone className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Homepage Sponsored Placements
            </h2>
            <p className="text-xs text-ink-muted">
              Add, edit, hide, or remove the banner(s) shown under Trending
              Products on the homepage.
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setIsNew(true);
            setEditing(createEmptyPlacement());
          }}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add New Placement
        </Button>
      </div>

      {slots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-canvas p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">
            No sponsored placements configured
          </p>
          <p className="text-xs text-ink-muted">
            The sponsored section is currently hidden on the homepage. Add a new
            placement whenever you want to promote a product.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setIsNew(true);
              setEditing(createEmptyPlacement());
            }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Placement
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className="rounded-2xl border border-border-subtle bg-canvas p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <Image
                  src={slot.logoUrl || "/images/sponsored/lodgehere-logo.png"}
                  alt={`${slot.title} logo`}
                  width={44}
                  height={44}
                  unoptimized
                  className="h-11 w-11 shrink-0 rounded-xl border border-emerald-border bg-surface object-cover"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={slot.isActive ? "emerald" : "default"}>
                      {slot.isActive ? "Live" : "Hidden"}
                    </Badge>
                    <span className="text-[11px] font-medium text-ink-muted">
                      {slot.badgeText}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-display text-sm font-bold text-ink">
                    {slot.title}
                  </p>
                  <p className="truncate font-mono text-[11px] text-ink-muted">
                    {slot.ctaUrl}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleToggleActive(slot)}
                >
                  {slot.isActive ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Show
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setIsNew(false);
                    setEditing({ ...slot });
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${slot.title}`}
                  onClick={() => setDeleteTarget(slot)}
                >
                  <Trash2
                    className="h-3.5 w-3.5 text-red-600"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove sponsored placement?"
        description={
          deleteTarget
            ? `This will remove "${deleteTarget.title}" from the homepage sponsored placements.`
            : ""
        }
        confirmLabel="Remove Placement"
        destructive
        isSubmitting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Card>
  );
}
