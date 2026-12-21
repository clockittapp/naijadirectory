"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Edit, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import {
  createTagServerAction,
  deleteCategoryServerAction,
  deleteTagServerAction,
  upsertCategoryServerAction,
} from "@/app/admin/categories/actions";
import type { AdminCategoryRow, AdminTagRow } from "@/modules/admin/taxonomy";

export function CategoriesAndTagsClient({
  categories,
  tags,
}: {
  categories: AdminCategoryRow[];
  tags: AdminTagRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [icon, setIcon] = React.useState("");
  const [parentId, setParentId] = React.useState<string>("");
  const [sortOrder, setSortOrder] = React.useState<number>(0);

  const [tagName, setTagName] = React.useState("");

  const resetCategoryForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setIcon("");
    setParentId("");
    setSortOrder(0);
  };

  const startEdit = (cat: AdminCategoryRow) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description ?? "");
    setIcon(cat.icon ?? "");
    setParentId(cat.parent_id ?? "");
    setSortOrder(cat.sort_order);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await upsertCategoryServerAction({
        id: editingId ?? undefined,
        name,
        description,
        icon,
        parentId: parentId || null,
        sortOrder,
        isActive: true,
      });
      if (!res.ok) {
        toast({ title: "Save failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: editingId ? "Category updated" : "Category created",
          variant: "success",
        });
        resetCategoryForm();
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategoryRow) => {
    setSaving(true);
    try {
      const res = await deleteCategoryServerAction(cat.id);
      if (!res.ok) {
        toast({
          title: "Cannot delete category",
          description: res.error,
          variant: "error",
        });
      } else {
        toast({ title: `Deleted ${cat.name}`, variant: "info" });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    setSaving(true);
    try {
      const res = await createTagServerAction(tagName);
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Tag created", variant: "success" });
        setTagName("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTag = async (tagId: string) => {
    setSaving(true);
    try {
      const res = await deleteTagServerAction(tagId);
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Tag deleted", variant: "info" });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const parentMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Categories List */}
      <div className="lg:col-span-2 space-y-6">
        <Card className="overflow-hidden">
          <div className="border-b border-border-subtle px-5 py-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">
              Categories &amp; Subcategories ({categories.length})
            </h2>
          </div>
          <div className="divide-y divide-border-subtle">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-surface-muted/40"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-ink">
                      {cat.name}
                    </span>
                    {cat.parent_id && (
                      <Badge variant="outline">
                        Subcategory of {parentMap.get(cat.parent_id) ?? "Parent"}
                      </Badge>
                    )}
                    <Badge variant="emerald">
                      {cat.productCount} products
                    </Badge>
                  </div>
                  {cat.description && (
                    <p className="text-xs text-ink-muted">{cat.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    <Edit className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDeleteCategory(cat)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Tags */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">
              Directory Tags ({tags.length})
            </h2>
          </div>

          <form onSubmit={handleCreateTag} className="flex gap-2">
            <Input
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="New tag name (e.g. Fintech, B2B, Lagos)..."
              className="h-10"
            />
            <Button type="submit" variant="emerald" size="sm" disabled={saving}>
              <Plus className="h-3.5 w-3.5" />
              Add Tag
            </Button>
          </form>

          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 py-1 text-xs font-medium text-ink"
              >
                #{tag.name}
                <span className="text-[10px] text-ink-muted">
                  ({tag.productCount})
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDeleteTag(tag.id)}
                  className="ml-1 text-ink-muted hover:text-red-600 cursor-pointer"
                  aria-label={`Delete tag ${tag.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Category Form */}
      <div>
        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink mb-4">
            {editingId ? "Edit Category" : "Create Category"}
          </h2>
          <form onSubmit={handleSaveCategory} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Category Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Artificial Intelligence"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Parent Category (optional)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-10 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-xs text-ink"
              >
                <option value="">None (Top-level category)</option>
                {categories
                  .filter((c) => c.id !== editingId && !c.parent_id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Icon Name or URL
              </label>
              <Input
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="e.g. Cpu, Wallet, Terminal"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe products in this category..."
                className="w-full rounded-2xl border border-border-subtle bg-surface px-3.5 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Sort Order
              </label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="submit"
                variant="emerald"
                size="sm"
                disabled={saving}
                className="flex-1"
              >
                {editingId ? "Update Category" : "Create Category"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetCategoryForm}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Edit, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { useToast } from "@/components/admin/toast";
import {
  createTagServerAction,
  deleteCategoryServerAction,
  deleteTagServerAction,
  upsertCategoryServerAction,
} from "@/app/admin/categories/actions";
import type { AdminCategoryRow, AdminTagRow } from "@/modules/admin/taxonomy";

export function CategoriesAndTagsClient({
  categories,
  tags,
}: {
  categories: AdminCategoryRow[];
  tags: AdminTagRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, setSaving] = React.useState(false);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [icon, setIcon] = React.useState("");
  const [parentId, setParentId] = React.useState<string>("");
  const [sortOrder, setSortOrder] = React.useState<number>(0);

  const [tagName, setTagName] = React.useState("");

  const resetCategoryForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setIcon("");
    setParentId("");
    setSortOrder(0);
  };

  const startEdit = (cat: AdminCategoryRow) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description ?? "");
    setIcon(cat.icon ?? "");
    setParentId(cat.parent_id ?? "");
    setSortOrder(cat.sort_order);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await upsertCategoryServerAction({
        id: editingId ?? undefined,
        name,
        description,
        icon,
        parentId: parentId || null,
        sortOrder,
        isActive: true,
      });
      if (!res.ok) {
        toast({ title: "Save failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: editingId ? "Category updated" : "Category created",
          variant: "success",
        });
        resetCategoryForm();
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategoryRow) => {
    setSaving(true);
    try {
      const res = await deleteCategoryServerAction(cat.id);
      if (!res.ok) {
        toast({
          title: "Cannot delete category",
          description: res.error,
          variant: "error",
        });
      } else {
        toast({ title: `Deleted ${cat.name}`, variant: "info" });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    setSaving(true);
    try {
      const res = await createTagServerAction(tagName);
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Tag created", variant: "success" });
        setTagName("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTag = async (tagId: string) => {
    setSaving(true);
    try {
      const res = await deleteTagServerAction(tagId);
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({ title: "Tag deleted", variant: "info" });
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const parentMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card className="overflow-hidden">
          <div className="border-b border-border-subtle px-5 py-4 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">
              Categories &amp; Subcategories ({categories.length})
            </h2>
          </div>
          <div className="divide-y divide-border-subtle">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-surface-muted/40"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-ink">
                      {cat.name}
                    </span>
                    {cat.parent_id && (
                      <Badge variant="outline">
                        Subcategory of {parentMap.get(cat.parent_id) ?? "Parent"}
                      </Badge>
                    )}
                    <Badge variant="emerald">
                      {cat.productCount} products
                    </Badge>
                  </div>
                  {cat.description && (
                    <p className="text-xs text-ink-muted">{cat.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    <Edit className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDeleteCategory(cat)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">
              Directory Tags ({tags.length})
            </h2>
          </div>

          <form onSubmit={handleCreateTag} className="flex gap-2">
            <Input
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="New tag name (e.g. Fintech, B2B, Lagos)..."
              className="h-10"
            />
            <Button type="submit" variant="emerald" size="sm" disabled={saving}>
              <Plus className="h-3.5 w-3.5" />
              Add Tag
            </Button>
          </form>

          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 py-1 text-xs font-medium text-ink"
              >
                #{tag.name}
                <span className="text-[10px] text-ink-muted">
                  ({tag.productCount})
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDeleteTag(tag.id)}
                  className="ml-1 text-ink-muted hover:text-red-600 cursor-pointer"
                  aria-label={`Delete tag ${tag.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </Card>
      </div>

      <div>
        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-ink mb-4">
            {editingId ? "Edit Category" : "Create Category"}
          </h2>
          <form onSubmit={handleSaveCategory} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Category Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Artificial Intelligence"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Parent Category (optional)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-10 w-full rounded-2xl border border-border-subtle bg-surface px-3 text-xs text-ink"
              >
                <option value="">None (Top-level category)</option>
                {categories
                  .filter((c) => c.id !== editingId && !c.parent_id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Icon Name or URL
              </label>
              <Input
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="e.g. Sparkles, Wallet, Terminal"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe products in this category..."
                className="w-full rounded-2xl border border-border-subtle bg-surface px-3.5 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Sort Order
              </label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                type="submit"
                variant="emerald"
                size="sm"
                disabled={saving}
                className="flex-1"
              >
                {editingId ? "Update Category" : "Create Category"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetCategoryForm}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
