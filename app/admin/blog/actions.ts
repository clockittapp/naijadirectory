"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import {
  createAdminBlogPost,
  deleteAdminBlogPost,
  importStarterBlogPostsToDb,
  toggleAdminBlogPostPublish,
  updateAdminBlogPost,
  type BlogPostInput,
} from "@/modules/blog/service";

function revalidateBlogPaths(slug?: string) {
  revalidatePath("/admin/blog");
  revalidatePath("/blog");
  if (slug) {
    revalidatePath(`/blog/${slug}`);
  }
  revalidatePath("/sitemap.xml");
}

export async function createBlogPostServerAction(input: BlogPostInput) {
  const session = await requireAdminPermission("manage_content");
  const res = await createAdminBlogPost({
    actorUserId: session.userId,
    input,
  });
  if (res.ok) {
    revalidateBlogPaths(input.slug);
  }
  return res;
}

export async function updateBlogPostServerAction(params: {
  id: string;
  input: BlogPostInput;
}) {
  const session = await requireAdminPermission("manage_content");
  const res = await updateAdminBlogPost({
    actorUserId: session.userId,
    id: params.id,
    input: params.input,
  });
  if (res.ok) {
    revalidateBlogPaths(params.input.slug);
  }
  return res;
}

export async function toggleBlogPostPublishServerAction(params: {
  id: string;
  slug: string;
  isPublished: boolean;
}) {
  const session = await requireAdminPermission("manage_content");
  const res = await toggleAdminBlogPostPublish({
    actorUserId: session.userId,
    id: params.id,
    isPublished: params.isPublished,
  });
  if (res.ok) {
    revalidateBlogPaths(params.slug);
  }
  return res;
}

export async function deleteBlogPostServerAction(params: {
  id: string;
  slug: string;
}) {
  const session = await requireAdminPermission("manage_content");
  const res = await deleteAdminBlogPost({
    actorUserId: session.userId,
    id: params.id,
  });
  if (res.ok) {
    revalidateBlogPaths(params.slug);
  }
  return res;
}

export async function importStarterBlogPostsServerAction() {
  const session = await requireAdminPermission("manage_content");
  const res = await importStarterBlogPostsToDb(session.userId);
  if (res.ok) {
    revalidateBlogPaths();
  }
  return res;
}
