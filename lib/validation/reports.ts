import { z } from "zod";

export const reportSchema = z.object({
  targetType: z.enum(["product", "review", "comment", "profile"]),
  targetId: z.string().uuid("Invalid target ID."),
  reason: z.enum([
    "fake_or_misleading",
    "impersonation",
    "broken_or_malicious_link",
    "inappropriate_content",
    "copyright_or_asset",
    "spam",
    "other",
  ]),
  details: z.string().trim().max(1000).optional(),
});

export type ReportInput = z.infer<typeof reportSchema>;
