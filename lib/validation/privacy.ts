import { z } from "zod";

export const dataDeletionRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  reason: z.string().trim().max(1000).optional(),
});

export type DataDeletionRequestInput = z.infer<typeof dataDeletionRequestSchema>;
