import { z } from "zod";
import { canonicalizeProductUrl } from "@/lib/utils";

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || canonicalizeProductUrl(val) !== null, {
    message: "Enter a valid http(s) URL.",
  });

export const founderProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9][a-z0-9_-]{2,31}$/,
      "Username must be 3-32 lowercase letters, numbers, underscores, or hyphens."
    ),
  bio: z.string().trim().max(400, "Bio must be 400 characters or fewer.").optional(),
  location: z.string().trim().max(80).optional(),
  websiteUrl: optionalUrl,
  xHandle: z.string().trim().max(60).optional(),
  linkedinUrl: optionalUrl,
  githubHandle: z.string().trim().max(60).optional(),
});

export const founderProductEditSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),
  tagline: z.string().trim().min(10).max(140),
  shortDescription: z.string().trim().min(20).max(300),
  fullDescription: z.string().trim().min(40).max(4000),
  pricingModel: z.enum(["free", "freemium", "paid", "open_source", "contact"]),
  availabilityStatus: z.enum(["live", "beta", "waitlist", "coming_soon"]),
  platforms: z
    .array(z.enum(["web", "android", "ios", "desktop", "api", "other"]))
    .min(1, "Select at least one platform."),
});

export const productUpdateSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),
  title: z.string().trim().min(4, "Title must be at least 4 characters.").max(120),
  body: z.string().trim().min(15, "Update body must be at least 15 characters.").max(2000),
});

export type FounderProfileInput = z.infer<typeof founderProfileSchema>;
export type FounderProductEditInput = z.infer<typeof founderProductEditSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
