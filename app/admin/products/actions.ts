"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import {
  bulkUpdateProducts,
  changeProductPublicationStatus,
  permanentlyDeleteProduct,
  updateAdminProduct,
} from "@/modules/admin/products";
import type {
  AvailabilityStatus,
  NigerianConnectionType,
  PricingModel,
  PublicationStatus,
  VerificationStatus,
} from "@/types/domain";

export async function updateAdminProductAction(params: {
  productId: string;
  name: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  websiteUrl: string;
  logoUrl?: string;
  primaryCategoryId: string;
  secondaryCategoryIds: string[];
  tagIds: string[];
  pricingModel: PricingModel;
  availabilityStatus: AvailabilityStatus;
  nigerianConnectionType: NigerianConnectionType;
  nigerianConnectionDescription: string;
  platforms: string[];
  seoTitle?: string;
  seoDescription?: string;
  isFeatured: boolean;
  verificationStatus: VerificationStatus;
}) {
  const session = await requireAdminPermission("manage_products");
  const res = await updateAdminProduct({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${params.productId}`);
    revalidatePath("/explore");
    revalidatePath("/");
  }
  return res;
}

export async function changeProductStatusAction(params: {
  productId: string;
  nextStatus: PublicationStatus;
  reason?: string;
}) {
  const session = await requireAdminPermission("manage_products");
  const res = await changeProductPublicationStatus({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${params.productId}`);
    revalidatePath("/explore");
    revalidatePath("/");
  }
  return res;
}

export async function bulkProductsAction(params: {
  productIds: string[];
  operation: "unpublish" | "suspend" | "archive" | "feature" | "unfeature";
  reason?: string;
}) {
  const session = await requireAdminPermission("manage_products");
  const res = await bulkUpdateProducts({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/products");
    revalidatePath("/explore");
    revalidatePath("/");
  }
  return res;
}

export async function deleteProductAction(productId: string) {
  const session = await requireAdminPermission("manage_products");
  const res = await permanentlyDeleteProduct({
    actorUserId: session.userId,
    productId,
  });

  if (res.ok) {
    revalidatePath("/admin/products");
    revalidatePath("/explore");
    revalidatePath("/");
  }
  return res;
}

