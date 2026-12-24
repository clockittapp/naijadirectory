import { z } from "zod";

export const productEventTypeSchema = z.enum([
  "impression",
  "detail_view",
  "outbound_click",
  "vote",
  "review",
  "share",
  "product_view",
  "product_unique_view",
  "website_click",
  "social_share",
  "copy_link",
]);

export const analyticsSourceSchema = z.enum(["web", "server", "posthog_webhook"]);

export const analyticsCaptureSchema = z.object({
  eventName: z.string().trim().min(1, "Event name is required.").max(120),
  distinctId: z.string().trim().min(1, "Distinct ID is required.").max(200),
  sessionId: z.string().trim().max(200).optional(),
  path: z.string().trim().max(1000).optional(),
  referrer: z.string().trim().max(2000).optional(),
  properties: z.record(z.unknown()).default({}),
  userProperties: z.record(z.unknown()).default({}),
  source: analyticsSourceSchema.default("web"),
  productId: z.string().uuid().optional(),
  productEventType: productEventTypeSchema.optional(),
});

export type AnalyticsCaptureInput = z.infer<typeof analyticsCaptureSchema>;
