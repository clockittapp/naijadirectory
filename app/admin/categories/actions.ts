"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import {
  createAdminTag,
  deleteAdminCategory,
  deleteAdminTag,
  upsertAdminCategory,
} from "@/modules/admin/taxonomy";

export async function upsertCategoryServerAction(params: {
  id?: string;
  name: string;
  description?: string;
  icon?: string;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}) {
  const session = await requireAdminPermission("manage_categories");
  const res = await upsertAdminCategory({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/categories");
    revalidatePath("/categories");
    revalidatePath("/explore");
  }
  return res;
}

export async function deleteCategoryServerAction(categoryId: string) {
  const session = await requireAdminPermission("manage_categories");
  const res = await deleteAdminCategory({
    actorUserId: session.userId,
    categoryId,
  });

  if (res.ok) {
    revalidatePath("/admin/categories");
    revalidatePath("/categories");
  }
  return res;
}

export async function createTagServerAction(name: string) {
  const session = await requireAdminPermission("manage_categories");
  const res = await createAdminTag({
    actorUserId: session.userId,
    name,
  });

  if (res.ok) {
    revalidatePath("/admin/categories");
  }
  return res;
}

export async function deleteTagServerAction(tagId: string) {
  const session = await requireAdminPermission("manage_categories");
  const res = await deleteAdminTag({
    actorUserId: session.userId,
    tagId,
  });

  if (res.ok) {
    revalidatePath("/admin/categories");
  }
  return res;
}
