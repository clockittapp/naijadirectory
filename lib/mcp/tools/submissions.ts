import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { AuthenticatedFounderContext } from "@/lib/mcp/auth";
import {
  buildBrowserConfirmationUrl,
  createConfirmationMetadata,
  isConfirmationExpired,
  readConfirmationMetadata,
  toSubmissionPreview,
  verifyPayloadIntegrity,
} from "@/lib/mcp/confirmation";
import { McpSafeError, toSafeMcpError } from "@/lib/mcp/errors";
import {
  createInMemoryRateLimiter,
  type McpRateLimiter,
} from "@/lib/mcp/rate-limit";
import { createSupabasePublicClient } from "@/lib/supabase/bearer";
import { canonicalizeProductUrl, slugify } from "@/lib/utils";
import { founderSubmissionSchema } from "@/lib/validation/submissions";
import { SUBMISSION_STATUS_LABELS } from "@/modules/submissions/lifecycle";
import {
  checkDuplicateCanonicalDomain,
  checkOwnPendingDuplicate,
  getUserSubmissions,
} from "@/modules/submissions/service";
import type { SubmissionStatus } from "@/types/domain";

const SUBMISSION_STATUS_VALUES = [
  "draft",
  "pending",
  "under_review",
  "changes_requested",
  "approved",
  "published",
  "rejected",
  "suspended",
  "archived",
] as const;

export const checkDuplicateInputSchema = z
  .object({
    websiteUrl: z
      .string()
      .trim()
      .min(1, "Website URL is required.")
      .max(500, "Website URL is too long."),
  })
  .strict();

export const prepareProductSubmissionInputSchema = founderSubmissionSchema.strict();

export const submitProductInputSchema = z
  .object({
    submissionId: z.string().uuid("Invalid submission ID."),
  })
  .strict();

export const getSubmissionStatusInputSchema = z
  .object({
    submissionId: z.string().uuid("Invalid submission ID.").optional(),
    status: z.enum(SUBMISSION_STATUS_VALUES).optional(),
  })
  .strict();

export interface ToolRateLimiters {
  checkDuplicate: McpRateLimiter;
  prepareSubmission: McpRateLimiter;
  submitProduct: McpRateLimiter;
  getSubmissionStatus: McpRateLimiter;
}

function createDefaultToolRateLimiters(): ToolRateLimiters {
  return {
    checkDuplicate: createInMemoryRateLimiter({
      windowMs: 60_000,
      maxRequests: 30,
    }),
    prepareSubmission: createInMemoryRateLimiter({
      windowMs: 60 * 60_000,
      maxRequests: 10,
    }),
    submitProduct: createInMemoryRateLimiter({
      windowMs: 60 * 60_000,
      maxRequests: 5,
    }),
    getSubmissionStatus: createInMemoryRateLimiter({
      windowMs: 60_000,
      maxRequests: 60,
    }),
  };
}

let toolRateLimiters: ToolRateLimiters = createDefaultToolRateLimiters();

export function setToolRateLimiters(next: Partial<ToolRateLimiters>): void {
  toolRateLimiters = { ...toolRateLimiters, ...next };
}

export function resetToolRateLimiters(): void {
  toolRateLimiters = createDefaultToolRateLimiters();
}

async function enforceToolRateLimit(
  limiter: McpRateLimiter,
  key: string
): Promise<void> {
  const result = await limiter.check(key);
  if (!result.allowed) {
    throw new McpSafeError(
      "RATE_LIMITED",
      `Rate limit exceeded. Retry after ${result.retryAfterSeconds} second(s).`
    );
  }
}

function requireFounder(
  founder: AuthenticatedFounderContext | null | undefined
): AuthenticatedFounderContext {
  if (!founder) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "Authentication with a valid NaijaLaunches OAuth 2.1 access token is required."
    );
  }
  if (!founder.clientId) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "Access token must be issued to an authorized OAuth 2.1 client."
    );
  }
  if (founder.accountStatus === "suspended") {
    throw new McpSafeError(
      "FORBIDDEN",
      "Your NaijaLaunches account is currently suspended."
    );
  }
  return founder;
}

function jsonToolResponse(payload: unknown, isError = false) {
  return {
    isError,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function toSafeSubmissionStatus(record: {
  id: string;
  product_id: string | null;
  submission_type: "founder" | "community";
  status: SubmissionStatus;
  submitted_payload: Record<string, unknown>;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}) {
  const payload = record.submitted_payload ?? {};
  return {
    id: record.id,
    productName: String(payload.name ?? "Untitled Product"),
    websiteUrl: String(payload.websiteUrl ?? ""),
    canonicalDomain: String(payload.canonicalDomain ?? ""),
    submissionType: record.submission_type,
    status: record.status,
    statusLabel: SUBMISSION_STATUS_LABELS[record.status] ?? record.status,
    reviewNotes: record.review_notes ?? null,
    productId: record.product_id ?? null,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
    reviewedAt: record.reviewed_at ?? null,
  };
}

export interface SubmissionToolOptions {
  publicClient?: SupabaseClient | null;
  founderContext?: AuthenticatedFounderContext | null;
  clientIpKey?: string;
}

export async function handleCheckDuplicateProduct(
  input: z.infer<typeof checkDuplicateInputSchema>,
  options?: SubmissionToolOptions
) {
  const parsed = checkDuplicateInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid website URL."
    );
  }

  const founder = options?.founderContext ?? null;
  const rateKey = founder
    ? `user:${founder.userId}`
    : (options?.clientIpKey ?? "ip:unknown");
  await enforceToolRateLimit(toolRateLimiters.checkDuplicate, rateKey);

  const canonical = canonicalizeProductUrl(parsed.data.websiteUrl);
  if (!canonical) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      "Enter a valid http(s) product website URL."
    );
  }

  const publicClient =
    founder?.supabase ??
    (options?.publicClient !== undefined
      ? options.publicClient
      : createSupabasePublicClient());

  if (!publicClient) {
    throw new McpSafeError(
      "SERVICE_UNAVAILABLE",
      "Directory data source is not configured."
    );
  }

  const publishedMatch = await checkDuplicateCanonicalDomain(
    canonical.canonicalDomain,
    publicClient
  );

  // Only expose the caller's own active pending submission when authenticated.
  // Never reveal another founder's drafts, pending, or rejected submissions.
  const ownPendingMatch = founder
    ? await checkOwnPendingDuplicate(
        founder.userId,
        canonical.canonicalDomain,
        founder.supabase
      )
    : { exists: false };

  return {
    ok: true as const,
    canonicalDomain: canonical.canonicalDomain,
    normalizedUrl: canonical.normalizedUrl,
    publishedMatch: publishedMatch.exists
      ? {
          exists: true,
          name: publishedMatch.existingName,
          slug: publishedMatch.existingSlug,
        }
      : { exists: false },
    ownPendingMatch: founder
      ? ownPendingMatch.exists
        ? {
            exists: true,
            submissionId: ownPendingMatch.submissionId,
            status: ownPendingMatch.status,
          }
        : { exists: false }
      : { exists: false },
  };
}

export async function handlePrepareProductSubmission(
  input: z.infer<typeof prepareProductSubmissionInputSchema>,
  options?: SubmissionToolOptions
) {
  const founder = requireFounder(options?.founderContext);
  await enforceToolRateLimit(
    toolRateLimiters.prepareSubmission,
    `user:${founder.userId}`
  );

  const parsed = prepareProductSubmissionInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid product submission fields."
    );
  }

  const canonical = canonicalizeProductUrl(parsed.data.websiteUrl);
  if (!canonical) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      "Enter a valid http(s) product website URL."
    );
  }

  // Policy: block if the same founder already has an active submission
  // (draft, pending, under_review, changes_requested) for this canonical domain.
  // Rejected/published/archived submissions do NOT block resubmission.
  const ownActive = await checkOwnPendingDuplicate(
    founder.userId,
    canonical.canonicalDomain,
    founder.supabase
  );
  if (ownActive.exists) {
    throw new McpSafeError(
      "DUPLICATE_PENDING",
      `You already have an active submission (${ownActive.status}) for ${canonical.canonicalDomain}. Complete or update that submission instead of creating a duplicate.`
    );
  }

  const publishedDuplicate = await checkDuplicateCanonicalDomain(
    canonical.canonicalDomain,
    founder.supabase
  );

  const suggestedSlug = slugify(parsed.data.name);
  const preview = toSubmissionPreview(
    parsed.data,
    canonical.normalizedUrl,
    canonical.canonicalDomain,
    suggestedSlug
  );

  const mcpConfirmation = createConfirmationMetadata({
    oauthClientId: founder.clientId as string,
    payload: preview,
  });

  const storedPayload: Record<string, unknown> = {
    ...preview,
    duplicateDetected: publishedDuplicate.exists,
    duplicateProductSlug: publishedDuplicate.existingSlug ?? null,
    mcpConfirmation,
  };

  const { data: created, error } = await founder.supabase
    .from("product_submissions")
    .insert({
      submitted_by: founder.userId,
      submission_type: "founder",
      status: "draft",
      submitted_payload: storedPayload,
    })
    .select("id")
    .single();

  if (error || !created?.id) {
    throw new McpSafeError(
      "INTERNAL_ERROR",
      "Could not prepare product submission preview."
    );
  }

  const submissionId = created.id as string;
  const confirmationUrl = buildBrowserConfirmationUrl(submissionId);

  return {
    ok: true as const,
    submissionId,
    status: "draft" as const,
    expiresAt: mcpConfirmation.expiresAt,
    confirmationUrl,
    preview,
    duplicateWarnings: {
      publishedMatch: publishedDuplicate.exists
        ? {
            exists: true,
            name: publishedDuplicate.existingName,
            slug: publishedDuplicate.existingSlug,
          }
        : { exists: false },
    },
    humanApprovalRequired: true as const,
    nextStep:
      "Ask the founder to open confirmationUrl in their browser while signed in to NaijaLaunches, review the submission, and click 'Confirm & Submit'. After browser confirmation, you may call submit_product with submissionId to verify completion.",
  };
}

export async function handleSubmitProduct(
  input: z.infer<typeof submitProductInputSchema>,
  options?: SubmissionToolOptions
) {
  const founder = requireFounder(options?.founderContext);
  await enforceToolRateLimit(
    toolRateLimiters.submitProduct,
    `user:${founder.userId}`
  );

  const parsed = submitProductInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid submission ID."
    );
  }

  const { data: record, error } = await founder.supabase
    .from("product_submissions")
    .select("id, submitted_by, status, submitted_payload")
    .eq("id", parsed.data.submissionId)
    .eq("submitted_by", founder.userId)
    .maybeSingle();

  if (error || !record) {
    throw new McpSafeError("NOT_FOUND", "Submission not found.");
  }

  const payload = (record.submitted_payload ?? {}) as Record<string, unknown>;
  const confirmation = readConfirmationMetadata(payload);
  if (!confirmation) {
    throw new McpSafeError(
      "FORBIDDEN",
      "This submission was not created through the MCP confirmation flow."
    );
  }

  if (confirmation.oauthClientId !== founder.clientId) {
    throw new McpSafeError(
      "FORBIDDEN",
      "This submission confirmation is bound to a different OAuth client."
    );
  }

  if (!verifyPayloadIntegrity(payload, confirmation)) {
    throw new McpSafeError(
      "FORBIDDEN",
      "Submission payload integrity verification failed."
    );
  }

  const status = record.status as SubmissionStatus;

  // Draft has NOT been confirmed in the browser yet — AI cannot submit it directly.
  if (status === "draft") {
    if (isConfirmationExpired(confirmation)) {
      throw new McpSafeError(
        "FORBIDDEN",
        "Confirmation window expired. Please run prepare_product_submission again."
      );
    }

    const confirmationUrl = buildBrowserConfirmationUrl(record.id as string);
    throw new McpSafeError(
      "FORBIDDEN",
      `Browser confirmation required before submission. Ask the founder to open ${confirmationUrl} and click 'Confirm & Submit'.`
    );
  }

  if (
    status !== "pending" ||
    confirmation.confirmedVia !== "browser" ||
    !confirmation.confirmedAt ||
    confirmation.confirmedByUserId !== founder.userId
  ) {
    throw new McpSafeError(
      "FORBIDDEN",
      "Submission is not in a browser-confirmed pending state."
    );
  }

  return {
    ok: true as const,
    submissionId: record.id as string,
    status: "pending" as const,
    statusLabel: SUBMISSION_STATUS_LABELS.pending,
    confirmedAt: confirmation.confirmedAt,
    message:
      "Your product submission has been confirmed by the founder in the browser and is queued for editorial review. It will not be published until approved.",
  };
}

export async function handleGetSubmissionStatus(
  input: z.infer<typeof getSubmissionStatusInputSchema>,
  options?: SubmissionToolOptions
) {
  const founder = requireFounder(options?.founderContext);
  await enforceToolRateLimit(
    toolRateLimiters.getSubmissionStatus,
    `user:${founder.userId}`
  );

  const parsed = getSubmissionStatusInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new McpSafeError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid status query parameters."
    );
  }

  const allMine = await getUserSubmissions(founder.userId, founder.supabase);

  if (parsed.data.submissionId) {
    const match = allMine.find(
      (item) =>
        item.id === parsed.data.submissionId &&
        item.submitted_by === founder.userId
    );
    if (!match) {
      throw new McpSafeError("NOT_FOUND", "Submission not found.");
    }
    return {
      ok: true as const,
      submissions: [toSafeSubmissionStatus(match)],
    };
  }

  const filtered = parsed.data.status
    ? allMine.filter((item) => item.status === parsed.data.status)
    : allMine;

  return {
    ok: true as const,
    submissions: filtered.map(toSafeSubmissionStatus),
  };
}

export function registerSubmissionTools(
  server: McpServer,
  options?: SubmissionToolOptions
): void {
  server.tool(
    "check_duplicate_product",
    "Check whether a product domain already exists in published listings. When authenticated, also checks whether the signed-in founder already has an active pending submission for that domain. Never exposes another founder's private submissions.",
    checkDuplicateInputSchema.shape,
    async (args) => {
      try {
        const data = await handleCheckDuplicateProduct(args, options);
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );

  server.tool(
    "prepare_product_submission",
    "Validate a founder product submission, check for active duplicates, save a draft preview, and return a secure browser-only confirmation URL. Requires an authenticated NaijaLaunches OAuth founder session. Never publishes automatically.",
    prepareProductSubmissionInputSchema.shape,
    async (args) => {
      try {
        const data = await handlePrepareProductSubmission(args, options);
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );

  server.tool(
    "submit_product",
    "Verify a browser-confirmed product submission is queued as pending for editorial review. Cannot bypass browser confirmation, replay a consumed confirmation, or auto-publish a product.",
    submitProductInputSchema.shape,
    async (args) => {
      try {
        const data = await handleSubmitProduct(args, options);
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );

  server.tool(
    "get_submission_status",
    "Retrieve the authenticated founder's own product submission statuses and founder-facing review notes. Never exposes another founder's submissions or internal moderation metadata.",
    getSubmissionStatusInputSchema.shape,
    async (args) => {
      try {
        const data = await handleGetSubmissionStatus(args, options);
        return jsonToolResponse(data);
      } catch (error) {
        return jsonToolResponse(toSafeMcpError(error), true);
      }
    }
  );
}
