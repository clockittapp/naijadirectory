"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import {
  communitySuggestionSchema,
  founderSubmissionSchema,
  ownershipClaimSchema,
} from "@/lib/validation/submissions";
import {
  createCommunitySuggestion,
  createFounderSubmission,
  createOwnershipClaim,
} from "@/modules/submissions/service";

export interface SubmissionActionState {
  error?: string;
  success?: string;
  warning?: string;
}

export async function submitFounderProductAction(
  _prevState: SubmissionActionState,
  formData: FormData
): Promise<SubmissionActionState> {
  const session = await requireAuthenticatedSession();

  const platforms = formData.getAll("platforms").map(String);

  const parsed = founderSubmissionSchema.safeParse({
    name: formData.get("name"),
    tagline: formData.get("tagline"),
    websiteUrl: formData.get("websiteUrl"),
    shortDescription: formData.get("shortDescription"),
    fullDescription: formData.get("fullDescription"),
    primaryCategoryId: formData.get("primaryCategoryId"),
    pricingModel: formData.get("pricingModel"),
    platforms,
    availabilityStatus: formData.get("availabilityStatus"),
    nigerianConnectionType: formData.get("nigerianConnectionType"),
    nigerianConnectionDescription:
      formData.get("nigerianConnectionDescription") || undefined,
    companyName: formData.get("companyName") || undefined,
    logoUrl: formData.get("logoUrl") || undefined,
    demoVideoUrl: formData.get("demoVideoUrl") || undefined,
    confirmedPublishable: formData.get("confirmedPublishable") === "on",
    declaredAuthorized: formData.get("declaredAuthorized") === "on",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your form fields.",
    };
  }

  const result = await createFounderSubmission(session.userId, parsed.data);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/dashboard/products");
  return {
    success:
      "Product submitted for free review! You can track its moderation status below.",
    warning: result.duplicateWarning,
  };
}

export async function submitCommunitySuggestionAction(
  _prevState: SubmissionActionState,
  formData: FormData
): Promise<SubmissionActionState> {
  const session = await requireAuthenticatedSession();

  const parsed = communitySuggestionSchema.safeParse({
    name: formData.get("name"),
    websiteUrl: formData.get("websiteUrl"),
    shortDescription: formData.get("shortDescription"),
    primaryCategoryId: formData.get("primaryCategoryId"),
    logoUrl: formData.get("logoUrl") || undefined,
    nigerianConnectionType: formData.get("nigerianConnectionType"),
    nigerianConnectionDescription:
      formData.get("nigerianConnectionDescription") || undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your suggestion fields.",
    };
  }

  const result = await createCommunitySuggestion(session.userId, parsed.data);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/dashboard/products");
  return {
    success:
      "Thank you! Your community suggestion has been queued for moderator review.",
    warning: result.duplicateWarning,
  };
}

export async function submitOwnershipClaimAction(
  _prevState: SubmissionActionState,
  formData: FormData
): Promise<SubmissionActionState> {
  const session = await requireAuthenticatedSession();

  const parsed = ownershipClaimSchema.safeParse({
    productId: formData.get("productId"),
    verificationType: formData.get("verificationType"),
    evidenceReference: formData.get("evidenceReference"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid claim details.",
    };
  }

  const result = await createOwnershipClaim(session.userId, parsed.data);
  if (!result.ok) {
    return { error: result.error };
  }

  return {
    success:
      "Ownership claim submitted. An administrator will review your verification evidence.",
  };
}
