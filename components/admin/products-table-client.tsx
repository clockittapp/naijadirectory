"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit, ExternalLink, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useToast } from "@/components/admin/toast";
import {
  bulkProductsAction,
  changeProductStatusAction,
  deleteProductAction,
} from "@/app/admin/products/actions";
import type { AdminProductRow } from "@/modules/admin/products";
import type { PublicationStatus } from "@/types/domain";

export function ProductsTableClient({ items }: { items: AdminProductRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(false);

  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    type: "delete" | "suspend" | "bulk_suspend" | null;
    productId?: string;
    productName?: string;
  }>({ open: false, type: null });

  const allSelected = items.length > 0 && selected.length === items.length;

  const toggleAll = () => {
    setSelected(allSelected ? [] : items.map((i) => i.id));
  };

  const toggleOne = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulk = async (
    operation: "unpublish" | "suspend" | "archive" | "feature" | "unfeature",
    reason?: string
  ) => {
    setLoading(true);
    try {
      const res = await bulkProductsAction({
        productIds: selected,
        operation,
        reason,
      });
      if (!res.ok) {
        toast({ title: "Bulk action failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: "Bulk update complete",
          description: `Updated ${res.count} product(s).`,
          variant: "success",
        });
        setSelected([]);
        router.refresh();
      }
    } finally {
      setLoading(false);
      setConfirmState({ open: false, type: null });
    }
  };

  const handleStatusChange = async (
    productId: string,
    nextStatus: PublicationStatus,
    reason?: string
  ) => {
    setLoading(true);
    try {
      const res = await changeProductStatusAction({
        productId,
        nextStatus,
        reason,
      });
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: "Product updated",
          description: `Status changed to ${nextStatus}.`,
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setLoading(false);
      setConfirmState({ open: false, type: null });
    }
  };

  const handleDelete = async (productId: string) => {
    setLoading(true);
    try {
      const res = await deleteProductAction(productId);
      if (!res.ok) {
        toast({ title: "Delete failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: "Product permanently deleted",
          variant: "info",
        });
        router.refresh();
      }
    } finally {
      setLoading(false);
      setConfirmState({ open: false, type: null });
    }
  };

  return (
    <div className="space-y-4">
      {selected.length > 0 && (
        <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-emerald-border bg-emerald-soft/40">
          <span className="text-xs font-semibold text-emerald-deep">
            {selected.length} product(s) selected
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => handleBulk("feature")}
            >
              Feature
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => handleBulk("unpublish")}
            >
              Unpublish
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() =>
                setConfirmState({ open: true, type: "bulk_suspend" })
              }
            >
              Suspend
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => handleBulk("archive")}
            >
              Archive
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No products found
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Adjust your search or category filter to see listings.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Select all products"
                      className="h-4 w-4 rounded accent-emerald-deep"
                    />
                  </th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Pricing</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Published</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-xs">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-surface-muted/50 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={selected.includes(item.id)}
                        onChange={() => toggleOne(item.id)}
                        aria-label={`Select ${item.name}`}
                        className="h-4 w-4 rounded accent-emerald-deep"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {item.logo_url ? (
                          <img
                            src={item.logo_url}
                            alt={item.name}
                            className="h-9 w-9 rounded-xl object-cover border border-border-subtle"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-soft font-display text-xs font-bold text-emerald-deep uppercase">
                            {item.name.slice(0, 2)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/admin/products/${item.id}`}
                              className="font-semibold text-ink hover:text-emerald-deep truncate max-w-[180px]"
                            >
                              {item.name}
                            </Link>
                            {item.is_featured && (
                              <Star className="h-3.5 w-3.5 text-emerald-deep shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-ink-muted truncate max-w-[220px]">
                            {item.tagline}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink">{item.categoryName}</td>
                    <td className="px-4 py-3.5 capitalize text-ink-muted">
                      {item.pricing_model.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          item.publication_status === "published"
                            ? "emerald"
                            : item.publication_status === "suspended"
                            ? "dark"
                            : "default"
                        }
                        className="capitalize"
                      >
                        {item.publication_status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                      {item.published_at
                        ? new Date(item.published_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/products/${item.slug}`}
                          target="_blank"
                          title="Open public product page"
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/admin/products/${item.id}`}
                          title="Edit product"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-2.5 py-1 text-[11px] font-semibold text-emerald-deep hover:bg-emerald-deep hover:text-white transition-colors"
                        >
                          <Edit className="h-3 w-3" />
                          Edit
                        </Link>
                        {item.publication_status === "published" ? (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                type: "suspend",
                                productId: item.id,
                                productName: item.name,
                              })
                            }
                            className="rounded-full border border-border-subtle px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink cursor-pointer"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              handleStatusChange(item.id, "published")
                            }
                            className="rounded-full border border-emerald-border px-2.5 py-1 text-[11px] font-semibold text-emerald-deep hover:bg-emerald-soft cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              type: "delete",
                              productId: item.id,
                              productName: item.name,
                            })
                          }
                          title="Permanently delete product"
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmModal
        open={confirmState.open}
        title={
          confirmState.type === "delete"
            ? `Permanently Delete ${confirmState.productName ?? "Product"}?`
            : confirmState.type === "bulk_suspend"
            ? `Suspend ${selected.length} Selected Product(s)?`
            : `Suspend ${confirmState.productName ?? "Product"}?`
        }
        description={
          confirmState.type === "delete"
            ? "This action cannot be undone. All associated reviews, votes, and images for this product will be permanently removed."
            : "Suspended products are immediately hidden from the public directory while preserving their data and history."
        }
        confirmLabel={
          confirmState.type === "delete" ? "Permanently Delete" : "Suspend"
        }
        destructive={true}
        requireReason={confirmState.type !== "delete"}
        isSubmitting={loading}
        onCancel={() => setConfirmState({ open: false, type: null })}
        onConfirm={async (reason) => {
          if (confirmState.type === "delete" && confirmState.productId) {
            await handleDelete(confirmState.productId);
          } else if (confirmState.type === "suspend" && confirmState.productId) {
            await handleStatusChange(confirmState.productId, "suspended", reason);
          } else if (confirmState.type === "bulk_suspend") {
            await handleBulk("suspend", reason);
          }
        }}
      />
    </div>
  );
}
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit, ExternalLink, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useToast } from "@/components/admin/toast";
import {
  bulkProductsAction,
  changeProductStatusAction,
  deleteProductAction,
} from "@/app/admin/products/actions";
import type { AdminProductRow } from "@/modules/admin/products";
import type { PublicationStatus } from "@/types/domain";

export function ProductsTableClient({ items }: { items: AdminProductRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [selected, setSelected] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(false);

  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    type: "delete" | "suspend" | "bulk_suspend" | null;
    productId?: string;
    productName?: string;
  }>({ open: false, type: null });

  const allSelected = items.length > 0 && selected.length === items.length;

  const toggleAll = () => {
    setSelected(allSelected ? [] : items.map((i) => i.id));
  };

  const toggleOne = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulk = async (
    operation: "unpublish" | "suspend" | "archive" | "feature" | "unfeature",
    reason?: string
  ) => {
    setLoading(true);
    try {
      const res = await bulkProductsAction({
        productIds: selected,
        operation,
        reason,
      });
      if (!res.ok) {
        toast({ title: "Bulk action failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: "Bulk update complete",
          description: `Updated ${res.count} product(s).`,
          variant: "success",
        });
        setSelected([]);
        router.refresh();
      }
    } finally {
      setLoading(false);
      setConfirmState({ open: false, type: null });
    }
  };

  const handleStatusChange = async (
    productId: string,
    nextStatus: PublicationStatus,
    reason?: string
  ) => {
    setLoading(true);
    try {
      const res = await changeProductStatusAction({
        productId,
        nextStatus,
        reason,
      });
      if (!res.ok) {
        toast({ title: "Failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: "Product updated",
          description: `Status changed to ${nextStatus}.`,
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setLoading(false);
      setConfirmState({ open: false, type: null });
    }
  };

  const handleDelete = async (productId: string) => {
    setLoading(true);
    try {
      const res = await deleteProductAction(productId);
      if (!res.ok) {
        toast({ title: "Delete failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: "Product permanently deleted",
          variant: "info",
        });
        router.refresh();
      }
    } finally {
      setLoading(false);
      setConfirmState({ open: false, type: null });
    }
  };

  return (
    <div className="space-y-4">
      {selected.length > 0 && (
        <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-emerald-border bg-emerald-soft/40">
          <span className="text-xs font-semibold text-emerald-deep">
            {selected.length} product(s) selected
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => handleBulk("feature")}
            >
              Feature
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => handleBulk("unpublish")}
            >
              Unpublish
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() =>
                setConfirmState({ open: true, type: "bulk_suspend" })
              }
            >
              Suspend
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={() => handleBulk("archive")}
            >
              Archive
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No products found
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Adjust your search or category filter to see listings.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Select all products"
                      className="h-4 w-4 rounded accent-emerald-deep"
                    />
                  </th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Pricing</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Published</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-xs">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-surface-muted/50 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={selected.includes(item.id)}
                        onChange={() => toggleOne(item.id)}
                        aria-label={`Select ${item.name}`}
                        className="h-4 w-4 rounded accent-emerald-deep"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {item.logo_url ? (
                          <img
                            src={item.logo_url}
                            alt={item.name}
                            className="h-9 w-9 rounded-xl object-cover border border-border-subtle"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-soft font-display text-xs font-bold text-emerald-deep uppercase">
                            {item.name.slice(0, 2)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/admin/products/${item.id}`}
                              className="font-semibold text-ink hover:text-emerald-deep truncate max-w-[180px]"
                            >
                              {item.name}
                            </Link>
                            {item.is_featured && (
                              <Sparkles className="h-3.5 w-3.5 text-emerald-deep shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-ink-muted truncate max-w-[220px]">
                            {item.tagline}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink">{item.categoryName}</td>
                    <td className="px-4 py-3.5 capitalize text-ink-muted">
                      {item.pricing_model.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          item.publication_status === "published"
                            ? "emerald"
                            : item.publication_status === "suspended"
                            ? "dark"
                            : "default"
                        }
                        className="capitalize"
                      >
                        {item.publication_status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                      {item.published_at
                        ? new Date(item.published_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/products/${item.slug}`}
                          target="_blank"
                          title="Open public product page"
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/admin/products/${item.id}`}
                          title="Edit product"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-2.5 py-1 text-[11px] font-semibold text-emerald-deep hover:bg-emerald-deep hover:text-white transition-colors"
                        >
                          <Edit className="h-3 w-3" />
                          Edit
                        </Link>
                        {item.publication_status === "published" ? (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                type: "suspend",
                                productId: item.id,
                                productName: item.name,
                              })
                            }
                            className="rounded-full border border-border-subtle px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink cursor-pointer"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              handleStatusChange(item.id, "published")
                            }
                            className="rounded-full border border-emerald-border px-2.5 py-1 text-[11px] font-semibold text-emerald-deep hover:bg-emerald-soft cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            setConfirmState({
                              open: true,
                              type: "delete",
                              productId: item.id,
                              productName: item.name,
                            })
                          }
                          title="Permanently delete product"
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmModal
        open={confirmState.open}
        title={
          confirmState.type === "delete"
            ? `Permanently Delete ${confirmState.productName ?? "Product"}?`
            : confirmState.type === "bulk_suspend"
            ? `Suspend ${selected.length} Selected Product(s)?`
            : `Suspend ${confirmState.productName ?? "Product"}?`
        }
        description={
          confirmState.type === "delete"
            ? "This action cannot be undone. All associated reviews, votes, and images for this product will be permanently removed."
            : "Suspended products are immediately hidden from the public directory while preserving their data and history."
        }
        confirmLabel={
          confirmState.type === "delete" ? "Permanently Delete" : "Suspend"
        }
        destructive={true}
        requireReason={confirmState.type !== "delete"}
        isSubmitting={loading}
        onCancel={() => setConfirmState({ open: false, type: null })}
        onConfirm={async (reason) => {
          if (confirmState.type === "delete" && confirmState.productId) {
            await handleDelete(confirmState.productId);
          } else if (confirmState.type === "suspend" && confirmState.productId) {
            await handleStatusChange(confirmState.productId, "suspended", reason);
          } else if (confirmState.type === "bulk_suspend") {
            await handleBulk("suspend", reason);
          }
        }}
      />
    </div>
  );
}
