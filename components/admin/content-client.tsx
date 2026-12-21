"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import { updateSiteContentServerAction } from "@/app/admin/content/actions";
import type { SiteContentRow } from "@/modules/admin/platform";

export function SiteContentClient({ sections }: { sections: SiteContentRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = React.useState<SiteContentRow | null>(
    sections[0] ?? null
  );
  const [title, setTitle] = React.useState(sections[0]?.title ?? "");
  const [jsonText, setJsonText] = React.useState(
    sections[0] ? JSON.stringify(sections[0].content, null, 2) : "{}"
  );
  const [isPublished, setIsPublished] = React.useState(
    sections[0]?.is_published ?? true
  );
  const [saving, setSaving] = React.useState(false);

  const chooseSection = (sec: SiteContentRow) => {
    setSelected(sec);
    setTitle(sec.title);
    setJsonText(JSON.stringify(sec.content, null, 2));
    setIsPublished(sec.is_published);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await updateSiteContentServerAction({
        id: selected.id,
        title,
        contentJson: jsonText,
        isPublished,
      });
      if (!res.ok) {
        toast({ title: "Save failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Website content updated", variant: "success" });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-2">
        {sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => chooseSection(sec)}
            className={
              selected?.id === sec.id
                ? "w-full text-left rounded-2xl border border-emerald-border bg-emerald-soft/60 p-4 cursor-pointer"
                : "w-full text-left rounded-2xl border border-border-subtle bg-surface p-4 hover:bg-surface-muted cursor-pointer"
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink">{sec.title}</span>
              <Badge variant={sec.is_published ? "emerald" : "default"}>
                {sec.is_published ? "Live" : "Hidden"}
              </Badge>
            </div>
            <p className="mt-1 font-mono text-[11px] text-ink-muted">
              {sec.section_key}
            </p>
          </button>
        ))}
      </div>

      <Card className="p-6 lg:col-span-2">
        {selected ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Section Title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Structured Content (JSON)
              </label>
              <textarea
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                rows={12}
                className="w-full rounded-2xl border border-border-subtle bg-canvas p-4 font-mono text-xs text-ink"
                required
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-emerald-deep"
                />
                Published on public website
              </label>

              <Button type="submit" variant="emerald" size="sm" disabled={saving}>
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Content"}
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-xs text-ink-muted">
            Select a content section to edit.
          </p>
        )}
      </Card>
    </div>
  );
}
