import { z } from "zod";

export const launchSubmissionSchema = z.object({
  productId: z.string().uuid("Select a valid product."),
  title: z
    .string()
    .trim()
    .min(4, "Launch title must be at least 4 characters.")
    .max(120, "Launch title must be 120 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(20, "Launch description must be at least 20 characters.")
    .max(2000),
  launchDate: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), {
      message: "Launch date must be YYYY-MM-DD.",
    }),
});

export const reviewSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, "Title is too short.").max(100),
  body: z.string().trim().min(15, "Review must be at least 15 characters.").max(2000),
  usageContext: z.string().trim().max(120).optional(),
});

export const founderResponseSchema = z.object({
  reviewId: z.string().uuid("Invalid review ID."),
  founderResponse: z
    .string()
    .trim()
    .min(5, "Response must be at least 5 characters.")
    .max(1000),
});

export const commentSchema = z.object({
  launchId: z.string().uuid("Invalid launch ID."),
  body: z
    .string()
    .trim()
    .min(2, "Comment cannot be empty.")
    .max(1500, "Comment must be 1500 characters or fewer."),
  parentCommentId: z.string().uuid().optional(),
});

export const collectionSchema = z.object({
  name: z.string().trim().min(2, "Collection name is required.").max(80),
  description: z.string().trim().max(300).optional(),
  visibility: z.enum(["public", "private"]),
});

export type LaunchSubmissionInput = z.infer<typeof launchSubmissionSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type FounderResponseInput = z.infer<typeof founderResponseSchema>;
export type CommentInput = z.infer<typeof commentSchema>;
export type CollectionInput = z.infer<typeof collectionSchema>;
