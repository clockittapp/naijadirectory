import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminProductDetail } from "@/modules/admin/products";
import { Badge } from "@/components/ui/badge";
import { ProductEditorForm } from "@/components/admin/product-editor-form";

export default async function AdminProductEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPermission("manage_products");
  const { id } = await params;
  const detail = await getAdminProductDetail(id);

  if (!detail) {
    notFound();
  }

  const product = detail.product;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Published Products
        </Link>

        <Link
          href={`/products/${String(product.slug)}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted"
        >
          Open Public Page
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">
          Edit: {String(product.name)}
        </h1>
        <Badge variant="emerald" className="capitalize">
          {String(product.publication_status)}
        </Badge>
      </div>

      <ProductEditorForm
        product={product}
        allCategories={detail.allCategories}
        allTags={detail.allTags}
        selectedTagIds={detail.selectedTagIds}
        selectedSecondaryCategoryIds={detail.selectedSecondaryCategoryIds}
      />
    </div>
  );
}

