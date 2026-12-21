"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, CheckCircle2, Rocket, Star, Archive } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import { updateLaunchServerAction } from "@/app/admin/launches/actions";
import type { AdminLaunchRow } from "@/modules/admin/launches";
import type { LaunchStatus } from "@/types/domain";

export function LaunchesManagementClient({
  launches,
}: {
  launches: AdminLaunchRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [launchDate, setLaunchDate] = React.useState("");
  const [bannerUrl, setBannerUrl] = React.useState("");

  const startEdit = (item: AdminLaunchRow) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setLaunchDate(item.launch_date ?? "");
    setBannerUrl(item.banner_image_url ?? "");
  };

  const runUpdate = async (
    launchId: string,
    payload: {
      status?: LaunchStatus;
      isFeatured?: boolean;
      title?: string;
      description?: string;
      launchDate?: string | null;
      bannerImageUrl?: string | null;
    }
  ) => {
    setBusyId(launchId);
    try {
      const res = await updateLaunchServerAction({ launchId, ...payload });
      if (!res.ok) {
        toast({ title: "Update failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Launch campaign updated", variant: "success" });
        setEditingId(null);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (launches.length === 0) {
    return (
      <Card className="p-12 text-center">
        <h2 className="font-display text-lg font-semibold text-ink">
          No launch campaigns found
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Scheduled and submitted product launch campaigns appear here.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {launches.map((item) => {
        const busy = busyId === item.id;
        const isEditing = editingId === item.id;

        return (
          <Card key={item.id} className="p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Rocket className="h-4 w-4 text-emerald-deep shrink-0" />
                  <Link
                    href={`/launches/${item.slug}`}
                    target="_blank"
                    className="font-display text-base font-bold text-ink hover:text-emerald-deep"
                  >
                    {item.title}
                  </Link>
                  <Badge
                    variant={
                      item.status === "published"
                        ? "emerald"
                        : item.status === "cancelled"
                        ? "dark"
                        : "default"
                    }
                    className="capitalize"
                  >
                    {item.status}
                  </Badge>
                  {item.is_featured && (
                    <Badge variant="emerald" className="gap-1">
                      <Star className="h-3 w-3" />
                      Featured Launch
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-ink-muted">
                  Product:{" "}
                  <Link
                    href={`/products/${item.productSlug}`}
                    target="_blank"
                    className="font-semibold text-ink hover:underline"
                  >
                    {item.productName}
                  </Link>{" "}
                  · Submitted by {item.submitterName} · {item.voteCount} votes
                </p>

                <p className="text-sm text-ink leading-relaxed">
                  {item.description}
                </p>

                <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  Launch Date:{" "}
                  <strong className="text-ink">
                    {item.launch_date ?? "Unscheduled"}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => (isEditing ? setEditingId(null) : startEdit(item))}
                  className="rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                >
                  {isEditing ? "Cancel Edit" : "Edit & Schedule"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runUpdate(item.id, { isFeatured: !item.is_featured })
                  }
                  className="rounded-full border border-emerald-border px-3 py-1.5 text-xs font-semibold text-emerald-deep hover:bg-emerald-soft cursor-pointer"
                >
                  {item.is_featured ? "Unfeature" : "Feature"}
                </button>
                {item.status !== "published" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runUpdate(item.id, { status: "published" })}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-deep px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Publish Launch
                  </button>
                )}
                {item.status !== "completed" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runUpdate(item.id, { status: "completed" })}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive / Complete
                  </button>
                )}
              </div>
            </div>

            {isEditing && (
              <div className="border-t border-border-subtle pt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Launch Title
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Scheduled Launch Date
                  </label>
                  <input
                    type="date"
                    value={launchDate}
                    onChange={(e) => setLaunchDate(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Banner / Media URL
                  </label>
                  <input
                    value={bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-9 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Launch Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runUpdate(item.id, {
                        title,
                        description,
                        launchDate: launchDate || null,
                        bannerImageUrl: bannerUrl || null,
                        status: launchDate ? "scheduled" : undefined,
                      })
                    }
                    className="rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                  >
                    Save &amp; Schedule
                  </button>
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, CheckCircle2, Rocket, Sparkles, Archive } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import { updateLaunchServerAction } from "@/app/admin/launches/actions";
import type { AdminLaunchRow } from "@/modules/admin/launches";
import type { LaunchStatus } from "@/types/domain";

export function LaunchesManagementClient({
  launches,
}: {
  launches: AdminLaunchRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [launchDate, setLaunchDate] = React.useState("");
  const [bannerUrl, setBannerUrl] = React.useState("");

  const startEdit = (item: AdminLaunchRow) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setLaunchDate(item.launch_date ?? "");
    setBannerUrl(item.banner_image_url ?? "");
  };

  const runUpdate = async (
    launchId: string,
    payload: {
      status?: LaunchStatus;
      isFeatured?: boolean;
      title?: string;
      description?: string;
      launchDate?: string | null;
      bannerImageUrl?: string | null;
    }
  ) => {
    setBusyId(launchId);
    try {
      const res = await updateLaunchServerAction({ launchId, ...payload });
      if (!res.ok) {
        toast({ title: "Update failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Launch campaign updated", variant: "success" });
        setEditingId(null);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (launches.length === 0) {
    return (
      <Card className="p-12 text-center">
        <h2 className="font-display text-lg font-semibold text-ink">
          No launch campaigns found
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Scheduled and submitted product launch campaigns appear here.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {launches.map((item) => {
        const busy = busyId === item.id;
        const isEditing = editingId === item.id;

        return (
          <Card key={item.id} className="p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Rocket className="h-4 w-4 text-emerald-deep shrink-0" />
                  <Link
                    href={`/launches/${item.slug}`}
                    target="_blank"
                    className="font-display text-base font-bold text-ink hover:text-emerald-deep"
                  >
                    {item.title}
                  </Link>
                  <Badge
                    variant={
                      item.status === "published"
                        ? "emerald"
                        : item.status === "cancelled"
                        ? "dark"
                        : "default"
                    }
                    className="capitalize"
                  >
                    {item.status}
                  </Badge>
                  {item.is_featured && (
                    <Badge variant="emerald" className="gap-1">
                      <Sparkles className="h-3 w-3" />
                      Featured Launch
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-ink-muted">
                  Product:{" "}
                  <Link
                    href={`/products/${item.productSlug}`}
                    target="_blank"
                    className="font-semibold text-ink hover:underline"
                  >
                    {item.productName}
                  </Link>{" "}
                  · Submitted by {item.submitterName} · {item.voteCount} votes
                </p>

                <p className="text-sm text-ink leading-relaxed">
                  {item.description}
                </p>

                <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  Launch Date:{" "}
                  <strong className="text-ink">
                    {item.launch_date ?? "Unscheduled"}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => (isEditing ? setEditingId(null) : startEdit(item))}
                  className="rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                >
                  {isEditing ? "Cancel Edit" : "Edit & Schedule"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runUpdate(item.id, { isFeatured: !item.is_featured })
                  }
                  className="rounded-full border border-emerald-border px-3 py-1.5 text-xs font-semibold text-emerald-deep hover:bg-emerald-soft cursor-pointer"
                >
                  {item.is_featured ? "Unfeature" : "Feature"}
                </button>
                {item.status !== "published" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runUpdate(item.id, { status: "published" })}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-deep px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Publish Launch
                  </button>
                )}
                {item.status !== "completed" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runUpdate(item.id, { status: "completed" })}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive / Complete
                  </button>
                )}
              </div>
            </div>

            {isEditing && (
              <div className="border-t border-border-subtle pt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Launch Title
                  </label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Scheduled Launch Date
                  </label>
                  <input
                    type="date"
                    value={launchDate}
                    onChange={(e) => setLaunchDate(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Banner / Media URL
                  </label>
                  <input
                    value={bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-9 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Launch Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-xs text-ink"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runUpdate(item.id, {
                        title,
                        description,
                        launchDate: launchDate || null,
                        bannerImageUrl: bannerUrl || null,
                        status: launchDate ? "scheduled" : undefined,
                      })
                    }
                    className="rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                  >
                    Save &amp; Schedule
                  </button>
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
