"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import {
  founderProductEditSchema,
  productUpdateSchema,
} from "@/lib/validation/founders";
import {
  publishProductUpdate,
  updateOwnedProduct,
} from "@/modules/founders/service";

export async function editOwnedProductAction(formData: FormData) {
  const session = await requireAuthenticatedSession();
  const platforms = formData.getAll("platforms").map(String);

  const parsed = founderProductEditSchema.safeParse({
    productId: formData.get("productId"),
    tagline: formData.get("tagline"),
    shortDescription: formData.get("shortDescription"),
    fullDescription: formData.get("fullDescription"),
    pricingModel: formData.get("pricingModel"),
    availabilityStatus: formData.get("availabilityStatus"),
    platforms,
  });

  if (!parsed.success) {
    return;
  }

  await updateOwnedProduct(session.userId, parsed.data);
  revalidatePath(`/dashboard/products/${parsed.data.productId}`);
  revalidatePath("/explore");
}

export async function publishProductUpdateAction(formData: FormData) {
  const session = await requireAuthenticatedSession();

  const parsed = productUpdateSchema.safeParse({
    productId: formData.get("productId"),
    title: formData.get("title"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return;
  }

  await publishProductUpdate(session.userId, parsed.data);
  revalidatePath(`/dashboard/products/${parsed.data.productId}`);
}
