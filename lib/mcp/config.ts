import { getAppUrl, getPublicSupabaseEnv } from "@/lib/env";

export const MCP_ENDPOINT_PATH = "/api/mcp";
export const OAUTH_PROTECTED_RESOURCE_METADATA_PATH =
  "/.well-known/oauth-protected-resource";
export const OAUTH_CONSENT_PATH = "/oauth/consent";

/**
 * Runtime kill switch for the remote MCP endpoint.
 * Defaults to enabled unless explicitly set to "false".
 */
export function isMcpEnabled(): boolean {
  const flag = process.env.MCP_ENABLED?.trim().toLowerCase();
  if (flag === "false" || flag === "0" || flag === "off") {
    return false;
  }
  return true;
}

/**
 * Returns the canonical public MCP endpoint URL derived dynamically
 * from getAppUrl() so moving from a Vercel URL to a custom domain
 * requires no code changes.
 */
export function getMcpResourceUrl(baseUrl?: string): string {
  const origin = (baseUrl ?? getAppUrl()).replace(/\/+$/, "");
  return `${origin}${MCP_ENDPOINT_PATH}`;
}

/**
 * Returns the RFC 9728 OAuth Protected Resource Metadata URL.
 */
export function getMcpProtectedResourceMetadataUrl(baseUrl?: string): string {
  const origin = (baseUrl ?? getAppUrl()).replace(/\/+$/, "");
  return `${origin}${OAUTH_PROTECTED_RESOURCE_METADATA_PATH}`;
}

/**
 * Returns the Supabase Auth OAuth 2.1 issuer URL when configured.
 */
export function getSupabaseAuthIssuer(): string | null {
  const env = getPublicSupabaseEnv();
  if (!env) {
    return null;
  }
  return `${env.url.replace(/\/+$/, "")}/auth/v1`;
}
