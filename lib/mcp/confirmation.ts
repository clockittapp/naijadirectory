import { createHash } from "node:crypto";
import { getAppUrl } from "@/lib/env";
import type { FounderSubmissionInput } from "@/lib/validation/submissions";

export const CONFIRMATION_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const CONFIRMATION_URL_PREFIX = "/dashboard/products/confirm";

export interface McpConfirmationMetadata {
  version: 1;
  oauthClientId: string;
  payloadHash: string;
  expiresAt: string;
  confirmedAt: string | null;
  confirmedByUserId: string | null;
  confirmedVia: "browser" | null;
  acknowledgedAt: string | null;
}

const SUBMISSION_CONTENT_KEYS = [
  "name",
  "tagline",
  "websiteUrl",
  "canonicalDomain",
  "suggestedSlug",
  "shortDescription",
  "fullDescription",
  "primaryCategoryId",
  "pricingModel",
  "platforms",
  "availabilityStatus",
  "nigerianConnectionType",
  "nigerianConnectionDescription",
  "companyName",
  "logoUrl",
  "demoVideoUrl",
  "confirmedPublishable",
  "declaredAuthorized",
] as const;

/**
 * Computes a deterministic SHA-256 hash of the validated submission payload
 * so tampering between prepare and confirm is detected.
 */
export function computeSubmissionPayloadHash(
  payload: Record<string, unknown>
): string {
  const canonical: Record<string, unknown> = {};
  for (const key of SUBMISSION_CONTENT_KEYS) {
    if (key in payload && payload[key] !== undefined) {
      const value = payload[key];
      canonical[key] = Array.isArray(value)
        ? [...value].map(String).sort()
        : value;
    }
  }
  return createHash("sha256")
    .update(JSON.stringify(canonical))
    .digest("hex");
}

/**
 * Builds the browser-only confirmation URL using only the submission UUID.
 * No secret confirmation tokens are placed in query strings, avoiding leakage
 * through URL logs, browser referrers, or analytics.
 */
export function buildBrowserConfirmationUrl(
  submissionId: string,
  baseUrl?: string
): string {
  const origin = (baseUrl ?? getAppUrl()).replace(/\/+$/, "");
  return `${origin}${CONFIRMATION_URL_PREFIX}/${encodeURIComponent(submissionId)}`;
}

/**
 * Builds initial confirmation metadata bound to founder, OAuth client, payload hash, and TTL.
 */
export function createConfirmationMetadata(params: {
  oauthClientId: string;
  payload: Record<string, unknown>;
  nowMs?: number;
}): McpConfirmationMetadata {
  const now = params.nowMs ?? Date.now();
  return {
    version: 1,
    oauthClientId: params.oauthClientId,
    payloadHash: computeSubmissionPayloadHash(params.payload),
    expiresAt: new Date(now + CONFIRMATION_TTL_MS).toISOString(),
    confirmedAt: null,
    confirmedByUserId: null,
    confirmedVia: null,
    acknowledgedAt: null,
  };
}

/**
 * Extracts and validates McpConfirmationMetadata from submitted_payload.
 */
export function readConfirmationMetadata(
  submittedPayload: Record<string, unknown> | null | undefined
): McpConfirmationMetadata | null {
  const raw = submittedPayload?.mcpConfirmation;
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  if (
    candidate.version !== 1 ||
    typeof candidate.oauthClientId !== "string" ||
    !candidate.oauthClientId.trim() ||
    typeof candidate.payloadHash !== "string" ||
    !candidate.payloadHash.trim() ||
    typeof candidate.expiresAt !== "string"
  ) {
    return null;
  }

  return {
    version: 1,
    oauthClientId: candidate.oauthClientId,
    payloadHash: candidate.payloadHash,
    expiresAt: candidate.expiresAt,
    confirmedAt:
      typeof candidate.confirmedAt === "string" ? candidate.confirmedAt : null,
    confirmedByUserId:
      typeof candidate.confirmedByUserId === "string"
        ? candidate.confirmedByUserId
        : null,
    confirmedVia: candidate.confirmedVia === "browser" ? "browser" : null,
    acknowledgedAt:
      typeof candidate.acknowledgedAt === "string"
        ? candidate.acknowledgedAt
        : null,
  };
}

export function isConfirmationExpired(
  metadata: McpConfirmationMetadata,
  nowMs = Date.now()
): boolean {
  const expiresMs = new Date(metadata.expiresAt).getTime();
  if (!Number.isFinite(expiresMs)) {
    return true;
  }
  return expiresMs <= nowMs;
}

export function verifyPayloadIntegrity(
  submittedPayload: Record<string, unknown>,
  metadata: McpConfirmationMetadata
): boolean {
  return computeSubmissionPayloadHash(submittedPayload) === metadata.payloadHash;
}

export function toSubmissionPreview(
  input: FounderSubmissionInput,
  normalizedUrl: string,
  canonicalDomain: string,
  suggestedSlug: string
) {
  return {
    name: input.name,
    tagline: input.tagline,
    websiteUrl: normalizedUrl,
    canonicalDomain,
    suggestedSlug,
    shortDescription: input.shortDescription,
    fullDescription: input.fullDescription,
    primaryCategoryId: input.primaryCategoryId,
    pricingModel: input.pricingModel,
    platforms: input.platforms,
    availabilityStatus: input.availabilityStatus,
    nigerianConnectionType: input.nigerianConnectionType,
    nigerianConnectionDescription: input.nigerianConnectionDescription ?? null,
    companyName: input.companyName ?? null,
    logoUrl: input.logoUrl ?? null,
    demoVideoUrl: input.demoVideoUrl ?? null,
    confirmedPublishable: input.confirmedPublishable,
    declaredAuthorized: input.declaredAuthorized,
  };
}
