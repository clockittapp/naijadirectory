import {
  createRemoteJWKSet,
  jwtVerify,
  type CryptoKey,
  type JWTPayload,
  type JWTVerifyGetKey,
} from "jose";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getMcpProtectedResourceMetadataUrl,
  getSupabaseAuthIssuer,
} from "@/lib/mcp/config";
import { McpSafeError } from "@/lib/mcp/errors";
import { createSupabaseBearerClient } from "@/lib/supabase/bearer";
import type { AccountStatus, UserRole } from "@/types/domain";

export const SUPPORTED_OAUTH_SCOPES = ["openid", "profile", "email"] as const;
export const DEFAULT_JWT_AUDIENCE = "authenticated";
export const ALLOWED_JWT_ALGORITHMS = ["ES256", "RS256"] as const;

// Confirmed in @supabase/auth-js AuthOAuthServerApi.revokeGrant docs and
// Supabase OAuth 2.1 Server docs: OAuth client_id claims are UUID strings.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface VerifiedMcpToken {
  accessToken: string;
  userId: string;
  email: string | null;
  clientId: string | null;
  scopes: string[];
  expiresAt: number;
  issuer: string;
}

export interface AuthenticatedFounderContext extends VerifiedMcpToken {
  username: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  supabase: SupabaseClient;
}

export type VerificationKey = CryptoKey | Uint8Array | JWTVerifyGetKey;

export interface VerifyBearerOptions {
  /** Optional override for issuer (useful in tests). */
  issuer?: string | null;
  /** Optional override for JWKS / verification key (useful in tests). */
  keyResolver?: VerificationKey;
  /** Expected audience claim. Defaults to "authenticated". */
  audience?: string | string[];
  /**
   * When true, requires a non-empty OAuth `client_id` claim so ordinary
   * website session tokens cannot be used where an OAuth 2.1 grant is expected.
   */
  requireOAuthClient?: boolean;
  /**
   * Optional required OAuth scopes.
   * NOTE: Supabase OAuth 2.1 access tokens do NOT emit a `scope` claim by default
   * (OIDC scopes govern ID tokens / UserInfo only). Only pass `requiredScopes`
   * when a Supabase Custom Access Token Hook explicitly injects a `scope` claim.
   */
  requiredScopes?: readonly string[];
}

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getSupabaseJwks(issuer: string) {
  const cached = jwksCache.get(issuer);
  if (cached) {
    return cached;
  }
  const jwksUrl = new URL(
    `${issuer.replace(/\/+$/, "")}/.well-known/jwks.json`
  );
  const jwks = createRemoteJWKSet(jwksUrl);
  jwksCache.set(issuer, jwks);
  return jwks;
}

/**
 * Extracts a Bearer token from the Authorization header.
 * Returns null when no Authorization header is present.
 * Throws McpSafeError("UNAUTHORIZED") for malformed headers.
 */
export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) {
    return null;
  }

  const trimmed = header.trim();
  if (!trimmed) {
    return null;
  }

  const match = /^Bearer\s+(\S+)$/i.exec(trimmed);
  if (!match?.[1]) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "Malformed Authorization header. Expected 'Bearer <token>'."
    );
  }

  return match[1];
}

function parseScopes(payload: JWTPayload): string[] {
  const rawScope = payload.scope;
  if (typeof rawScope === "string" && rawScope.trim()) {
    return rawScope.trim().split(/\s+/);
  }
  const rawScopes = payload.scopes;
  if (Array.isArray(rawScopes)) {
    return rawScopes.filter(
      (s): s is string => typeof s === "string" && s.length > 0
    );
  }
  return [];
}

/**
 * Checks whether a token carries all required OAuth scopes.
 */
export function hasRequiredScopes(
  grantedScopes: readonly string[],
  requiredScopes: readonly string[]
): boolean {
  if (requiredScopes.length === 0) {
    return true;
  }
  const granted = new Set(grantedScopes);
  return requiredScopes.every((scope) => granted.has(scope));
}

async function runJwtVerify(
  token: string,
  keyResolver: VerificationKey,
  verifyOptions: Parameters<typeof jwtVerify>[2]
): Promise<JWTPayload> {
  if (typeof keyResolver === "function") {
    const { payload } = await jwtVerify(token, keyResolver, verifyOptions);
    return payload;
  }
  const { payload } = await jwtVerify(token, keyResolver, verifyOptions);
  return payload;
}

/**
 * Cryptographically verifies a Supabase Auth OAuth 2.1 access token via JWKS.
 * Never trusts unverified JWT payloads.
 * - Defaults `audience` validation to `"authenticated"`.
 * - Pins accepted signing algorithms to asymmetric `ES256` and `RS256`.
 * - Extracts `client_id` and optionally enforces `requireOAuthClient`.
 */
export async function verifyMcpAccessToken(
  token: string,
  options?: VerifyBearerOptions
): Promise<VerifiedMcpToken> {
  const trimmed = token.trim();
  if (!trimmed) {
    throw new McpSafeError("UNAUTHORIZED", "Missing Bearer access token.");
  }

  const issuer =
    options?.issuer !== undefined ? options.issuer : getSupabaseAuthIssuer();
  if (!issuer) {
    throw new McpSafeError(
      "SERVICE_UNAVAILABLE",
      "OAuth authorization server is not configured."
    );
  }

  const normalizedIssuer = issuer.replace(/\/+$/, "");
  const keyResolver: VerificationKey =
    options?.keyResolver ?? getSupabaseJwks(normalizedIssuer);

  let payload: JWTPayload;
  try {
    const verifyOptions: Parameters<typeof jwtVerify>[2] = {
      issuer: normalizedIssuer,
      audience: options?.audience ?? DEFAULT_JWT_AUDIENCE,
      algorithms: [...ALLOWED_JWT_ALGORITHMS],
      clockTolerance: 5,
    };

    payload = await runJwtVerify(trimmed, keyResolver, verifyOptions);
  } catch {
    throw new McpSafeError("UNAUTHORIZED", "Invalid or expired access token.");
  }

  const userId = typeof payload.sub === "string" ? payload.sub.trim() : "";
  if (!userId) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "Access token is missing a valid subject claim."
    );
  }

  const expiresAt = typeof payload.exp === "number" ? payload.exp : 0;
  if (!expiresAt) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "Access token is missing an expiration claim."
    );
  }

  const rawClientId =
    typeof payload.client_id === "string" && payload.client_id.trim()
      ? payload.client_id.trim()
      : null;

  if (rawClientId && !UUID_PATTERN.test(rawClientId)) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "Access token contains an invalid OAuth client identifier."
    );
  }

  const clientId = rawClientId;

  if (options?.requireOAuthClient && !clientId) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "Access token must be issued to an authorized OAuth 2.1 client."
    );
  }

  const scopes = parseScopes(payload);
  if (
    options?.requiredScopes &&
    !hasRequiredScopes(scopes, options.requiredScopes)
  ) {
    throw new McpSafeError(
      "FORBIDDEN",
      "Access token does not include the required OAuth scopes."
    );
  }

  const email =
    typeof payload.email === "string" && payload.email.trim()
      ? payload.email.trim()
      : null;

  return {
    accessToken: trimmed,
    userId,
    email,
    clientId,
    scopes,
    expiresAt,
    issuer: normalizedIssuer,
  };
}

/**
 * Resolves a verified Bearer token to the existing NaijaLaunches founder profile
 * using a Bearer-scoped Supabase client (RLS enforced; never uses service role).
 * Rejects suspended accounts or missing profiles.
 */
export async function resolveAuthenticatedFounder(
  request: Request,
  options?: VerifyBearerOptions & {
    bearerClientFactory?: (accessToken: string) => SupabaseClient | null;
  }
): Promise<AuthenticatedFounderContext> {
  const token = extractBearerToken(request);
  if (!token) {
    throw new McpSafeError("UNAUTHORIZED", "Authentication required.");
  }

  const verified = await verifyMcpAccessToken(token, options);
  const clientFactory =
    options?.bearerClientFactory ?? createSupabaseBearerClient;
  const supabase = clientFactory(verified.accessToken);

  if (!supabase) {
    throw new McpSafeError(
      "SERVICE_UNAVAILABLE",
      "Supabase authentication backend is not configured."
    );
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, role, account_status")
    .eq("id", verified.userId)
    .maybeSingle();

  if (error || !profile) {
    throw new McpSafeError(
      "UNAUTHORIZED",
      "No active NaijaLaunches account was found for this token."
    );
  }

  const accountStatus: AccountStatus =
    profile.account_status === "suspended" ? "suspended" : "active";

  if (accountStatus === "suspended") {
    throw new McpSafeError(
      "FORBIDDEN",
      "Your NaijaLaunches account is currently suspended."
    );
  }

  return {
    ...verified,
    username: String(profile.username ?? ""),
    displayName: String(profile.display_name ?? ""),
    role: (profile.role as UserRole) ?? "member",
    accountStatus,
    supabase,
  };
}

/**
 * Builds the RFC 9728 WWW-Authenticate Bearer challenge header pointing MCP clients
 * to the Protected Resource Metadata document.
 */
export function buildWwwAuthenticateHeader(baseUrl?: string): string {
  const metadataUrl = getMcpProtectedResourceMetadataUrl(baseUrl);
  return `Bearer resource_metadata="${metadataUrl}"`;
}
