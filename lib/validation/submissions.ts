import { z } from "zod";
import { canonicalizeProductUrl } from "@/lib/utils";

const urlField = z
  .string()
  .trim()
  .refine((val) => canonicalizeProductUrl(val) !== null, {
    message: "Enter a valid http(s) product website URL.",
  });

export const founderSubmissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters.")
    .max(80, "Product name must be 80 characters or fewer."),
  tagline: z
    .string()
    .trim()
    .min(10, "Tagline must be at least 10 characters.")
    .max(140, "Tagline must be 140 characters or fewer."),
  websiteUrl: urlField,
  shortDescription: z
    .string()
    .trim()
    .min(20, "Short description must be at least 20 characters.")
    .max(300, "Short description must be 300 characters or fewer."),
  fullDescription: z
    .string()
    .trim()
    .min(40, "Full description must be at least 40 characters.")
    .max(4000, "Full description must be 4000 characters or fewer."),
  primaryCategoryId: z.string().min(1, "Select a primary category."),
  pricingModel: z.enum(["free", "freemium", "paid", "open_source", "contact"]),
  platforms: z
    .array(z.enum(["web", "android", "ios", "desktop", "api", "other"]))
    .min(1, "Select at least one supported platform."),
  availabilityStatus: z.enum(["live", "beta", "waitlist", "coming_soon"]),
  nigerianConnectionType: z.enum([
    "nigerian_founded",
    "nigerian_built",
    "nigerian_origin",
  ]),
  nigerianConnectionDescription: z
    .string()
    .trim()
    .min(15, "Explain the Nigerian founder or builder connection.")
    .max(600),
  companyName: z.string().trim().max(100).optional(),
  logoUrl: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || canonicalizeProductUrl(val) !== null, {
      message: "Logo URL must be a valid http(s) URL.",
    }),
  demoVideoUrl: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || canonicalizeProductUrl(val) !== null, {
      message: "Demo URL must be a valid http(s) URL.",
    }),
  confirmedPublishable: z.literal(true, {
    errorMap: () => ({
      message: "Confirm that submitted information and media may be published.",
    }),
  }),
  declaredAuthorized: z.literal(true, {
    errorMap: () => ({
      message: "Declare that you are authorised to submit this product.",
    }),
  }),
});

export const communitySuggestionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters.")
    .max(80),
  websiteUrl: urlField,
  shortDescription: z
    .string()
    .trim()
    .min(15, "Provide a short explanation of what the product does.")
    .max(300),
  primaryCategoryId: z.string().min(1, "Select a suggested category."),
  logoUrl: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || canonicalizeProductUrl(val) !== null, {
      message: "Logo URL must be a valid http(s) URL.",
    }),
  nigerianConnectionType: z.enum([
    "nigerian_founded",
    "nigerian_built",
    "nigerian_origin",
  ]),
  nigerianConnectionDescription: z
    .string()
    .trim()
    .min(15, "Explain why you believe it is Nigerian-built or Nigerian-founded.")
    .max(500),
});

export const moderationDecisionSchema = z.object({
  submissionId: z.string().uuid("Invalid submission ID."),
  nextStatus: z.enum([
    "under_review",
    "changes_requested",
    "approved",
    "published",
    "rejected",
    "suspended",
    "archived",
  ]),
  reviewNotes: z.string().trim().max(1000).optional(),
});

export const ownershipClaimSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),
  verificationType: z.enum([
    "official_domain_email",
    "website_token",
    "official_social",
    "manual_evidence",
  ]),
  evidenceReference: z
    .string()
    .trim()
    .min(5, "Provide verification details or reference.")
    .max(500),
});

export type FounderSubmissionInput = z.infer<typeof founderSubmissionSchema>;
export type CommunitySuggestionInput = z.infer<typeof communitySuggestionSchema>;
export type ModerationDecisionInput = z.infer<typeof moderationDecisionSchema>;
export type OwnershipClaimInput = z.infer<typeof ownershipClaimSchema>;
