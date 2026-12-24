import { getAppUrl } from "@/lib/env";

const ALLOWED_METHODS = "POST, GET, DELETE, OPTIONS";
const ALLOWED_HEADERS =
  "Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version";

export interface OriginValidationResult {
  allowed: boolean;
  /** Exact matched Origin header to echo back in Access-Control-Allow-Origin, or null for server-to-server requests with no Origin. */
  corsOrigin: string | null;
}

function normalizeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

function normalizeHostToOrigin(hostOrUrl: string | undefined): string | null {
  const trimmed = hostOrUrl?.trim();
  if (!trimmed) return null;
  const withScheme =
    trimmed.startsWith("http://") || trimmed.startsWith("https://")
      ? trimmed
      : `https://${trimmed}`;
  return normalizeOrigin(withScheme);
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

/**
 * Computes the exact allowlist of trusted browser origins for /api/mcp.
 * Supports:
 * - Canonical app URL (getAppUrl())
 * - Exact current Vercel deployment (VERCEL_URL)
 * - Vercel production domain (VERCEL_PROJECT_PRODUCTION_URL)
 * - Explicitly configured origins via MCP_ALLOWED_ORIGINS (comma-separated)
 * Never allows arbitrary *.vercel.app subdomains.
 */
export function getAllowedMcpOrigins(): Set<string> {
  const allowed = new Set<string>();

  const appOrigin = normalizeOrigin(getAppUrl());
  if (appOrigin) {
    allowed.add(appOrigin);
  }

  const vercelProdOrigin = normalizeHostToOrigin(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
  );
  if (vercelProdOrigin) {
    allowed.add(vercelProdOrigin);
  }

  const vercelCurrentOrigin = normalizeHostToOrigin(process.env.VERCEL_URL);
  if (vercelCurrentOrigin) {
    allowed.add(vercelCurrentOrigin);
  }

  const extra = process.env.MCP_ALLOWED_ORIGINS?.trim();
  if (extra) {
    for (const candidate of extra.split(",")) {
      const normalized = normalizeOrigin(candidate);
      if (normalized) {
        allowed.add(normalized);
      }
    }
  }

  return allowed;
}

/**
 * Validates the incoming Origin header for browser requests.
 * - Missing Origin header: allowed (server-to-server MCP clients).
 * - Present Origin header: allowed only if in the explicit allowlist,
 *   or if http://localhost / http://127.0.0.1 outside production.
 */
export function validateMcpOrigin(request: Request): OriginValidationResult {
  const rawOrigin = request.headers.get("origin");
  if (!rawOrigin || !rawOrigin.trim()) {
    return { allowed: true, corsOrigin: null };
  }

  const origin = normalizeOrigin(rawOrigin);
  if (!origin) {
    return { allowed: false, corsOrigin: null };
  }

  if (getAllowedMcpOrigins().has(origin)) {
    return { allowed: true, corsOrigin: origin };
  }

  if (process.env.NODE_ENV !== "production" && isLocalhostOrigin(origin)) {
    return { allowed: true, corsOrigin: origin };
  }

  return { allowed: false, corsOrigin: null };
}

/**
 * Builds origin-aware CORS headers without wildcard Access-Control-Allow-Origin.
 * Always includes Vary: Origin so intermediaries cache per origin safely.
 */
export function buildMcpCorsHeaders(
  corsOrigin: string | null
): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": ALLOWED_METHODS,
    "Access-Control-Allow-Headers": ALLOWED_HEADERS,
    Vary: "Origin",
  };

  if (corsOrigin) {
    headers["Access-Control-Allow-Origin"] = corsOrigin;
  }

  return headers;
}

/**
 * Applies origin-aware CORS headers to an existing Response without overwriting
 * headers that already exist (except ensuring Vary includes Origin).
 */
export function applyMcpCorsHeaders(
  response: Response,
  corsOrigin: string | null
): Response {
  const headers = new Headers(response.headers);
  const cors = buildMcpCorsHeaders(corsOrigin);

  for (const [key, value] of Object.entries(cors)) {
    if (key.toLowerCase() === "vary") {
      const existing = headers.get("vary");
      if (!existing) {
        headers.set("Vary", value);
      } else if (!existing.toLowerCase().includes("origin")) {
        headers.set("Vary", `${existing}, Origin`);
      }
    } else if (!headers.has(key)) {
      headers.set(key, value);
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
