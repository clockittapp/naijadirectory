import { generateKeyPair, SignJWT } from "jose";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  GET as metadataGet,
  OPTIONS as metadataOptions,
} from "@/app/.well-known/oauth-protected-resource/route";
import { sanitizeNextPath } from "@/lib/auth/redirects";
import {
  buildWwwAuthenticateHeader,
  extractBearerToken,
  hasRequiredScopes,
  resolveAuthenticatedFounder,
  verifyMcpAccessToken,
} from "@/lib/mcp/auth";

const TEST_ISSUER = "https://projectref.supabase.co/auth/v1";

let rsaPrivateKey: CryptoKey;
let rsaPublicKey: CryptoKey;
let wrongRsaPrivateKey: CryptoKey;
let ecPrivateKey: CryptoKey;
let ecPublicKey: CryptoKey;

beforeAll(async () => {
  const rsa = await generateKeyPair("RS256");
  rsaPrivateKey = rsa.privateKey;
  rsaPublicKey = rsa.publicKey;

  const otherRsa = await generateKeyPair("RS256");
  wrongRsaPrivateKey = otherRsa.privateKey;

  const ec = await generateKeyPair("ES256");
  ecPrivateKey = ec.privateKey;
  ecPublicKey = ec.publicKey;
});

async function signToken(
  claims: Record<string, unknown>,
  options?: {
    alg?: "RS256" | "ES256";
    key?: CryptoKey;
    issuer?: string;
    audience?: string | null;
    expiresIn?: string | number;
    omitExp?: boolean;
  }
) {
  const alg = options?.alg ?? "RS256";
  const key = options?.key ?? (alg === "ES256" ? ecPrivateKey : rsaPrivateKey);

  const jwt = new SignJWT(claims)
    .setProtectedHeader({ alg })
    .setIssuedAt()
    .setIssuer(options?.issuer ?? TEST_ISSUER);

  if (options?.audience !== null) {
    jwt.setAudience(options?.audience ?? "authenticated");
  }

  if (!options?.omitExp) {
    jwt.setExpirationTime(options?.expiresIn ?? "1h");
  }

  return jwt.sign(key);
}

function mockProfileClient(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = {};
  const self = () => chain;
  chain.select = vi.fn(self);
  chain.eq = vi.fn(self);
  chain.maybeSingle = vi.fn(async () => result);
  return {
    from: vi.fn(() => chain),
  } as unknown as SupabaseClient;
}

describe("Stage C: Bearer Token Extraction & Scope Checks", () => {
  it("extracts valid Bearer tokens and returns null when absent", () => {
    expect(
      extractBearerToken(new Request("http://localhost:3000/api/mcp"))
    ).toBeNull();

    expect(
      extractBearerToken(
        new Request("http://localhost:3000/api/mcp", {
          headers: { Authorization: "Bearer abc.def.ghi" },
        })
      )
    ).toBe("abc.def.ghi");
  });

  it("rejects malformed Authorization headers", () => {
    expect(() =>
      extractBearerToken(
        new Request("http://localhost:3000/api/mcp", {
          headers: { Authorization: "Basic dXNlcjpwYXNz" },
        })
      )
    ).toThrow(/Malformed Authorization header/);
  });

  it("enforces required OAuth scopes accurately", () => {
    expect(hasRequiredScopes(["openid", "profile"], ["openid"])).toBe(true);
    expect(hasRequiredScopes(["openid"], ["openid", "email"])).toBe(false);
    expect(hasRequiredScopes([], [])).toBe(true);
  });
});

const TEST_CLIENT_ID = "9a8b7c6d-5e4f-4a2b-9c0d-9e8f7a6b5c4d";
const TEST_CLIENT_ID_2 = "12345678-1234-4123-8123-123456789abc";

describe("Stage C: Cryptographic Access Token Verification (ES256 & RS256)", () => {
  it("verifies a valid RS256 OAuth 2.1 access token with default authenticated audience and extracts client_id", async () => {
    const token = await signToken({
      sub: "user-uuid-123",
      email: "founder@example.ng",
      client_id: TEST_CLIENT_ID,
      scope: "openid profile email",
    });

    const verified = await verifyMcpAccessToken(token, {
      issuer: TEST_ISSUER,
      keyResolver: rsaPublicKey,
      requiredScopes: ["openid", "profile"],
    });

    expect(verified.userId).toBe("user-uuid-123");
    expect(verified.email).toBe("founder@example.ng");
    expect(verified.clientId).toBe(TEST_CLIENT_ID);
    expect(verified.scopes).toEqual(["openid", "profile", "email"]);
    expect(verified.issuer).toBe(TEST_ISSUER);
    expect(verified.expiresAt).toBeGreaterThan(0);
  });

  it("verifies a valid ES256 OAuth 2.1 access token without a scope claim", async () => {
    const token = await signToken(
      {
        sub: "user-ec-1",
        client_id: TEST_CLIENT_ID_2,
      },
      { alg: "ES256", key: ecPrivateKey }
    );

    const verified = await verifyMcpAccessToken(token, {
      issuer: TEST_ISSUER,
      keyResolver: ecPublicKey,
      requireOAuthClient: true,
    });

    expect(verified.userId).toBe("user-ec-1");
    expect(verified.clientId).toBe(TEST_CLIENT_ID_2);
    expect(verified.scopes).toEqual([]);
  });

  it("rejects non-UUID client_id claims with UNAUTHORIZED", async () => {
    const badClientToken = await signToken({
      sub: "user-1",
      client_id: "not-a-valid-uuid",
    });

    await expect(
      verifyMcpAccessToken(badClientToken, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects tokens with wrong or missing audience under default validation", async () => {
    const wrongAud = await signToken(
      { sub: "user-1", client_id: TEST_CLIENT_ID },
      { audience: "service_role" }
    );
    await expect(
      verifyMcpAccessToken(wrongAud, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const missingAud = await signToken(
      { sub: "user-1", client_id: TEST_CLIENT_ID },
      { audience: null }
    );
    await expect(
      verifyMcpAccessToken(missingAud, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects unsupported symmetric algorithms such as HS256", async () => {
    const secret = new TextEncoder().encode("super-secret-symmetric-key-32bytes!");
    const hs256Token = await new SignJWT({
      sub: "user-1",
      client_id: TEST_CLIENT_ID,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer(TEST_ISSUER)
      .setAudience("authenticated")
      .setExpirationTime("1h")
      .sign(secret);

    await expect(
      verifyMcpAccessToken(hs256Token, {
        issuer: TEST_ISSUER,
        keyResolver: secret,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects tokens missing client_id when requireOAuthClient is enabled", async () => {
    const browserToken = await signToken({
      sub: "user-browser-1",
      email: "user@naija.dev",
    });

    const allowedDefault = await verifyMcpAccessToken(browserToken, {
      issuer: TEST_ISSUER,
      keyResolver: rsaPublicKey,
    });
    expect(allowedDefault.clientId).toBeNull();

    await expect(
      verifyMcpAccessToken(browserToken, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
        requireOAuthClient: true,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects expired tokens", async () => {
    const expired = await signToken(
      { sub: "user-uuid-123", scope: "openid" },
      { expiresIn: Math.floor(Date.now() / 1000) - 60 }
    );

    await expect(
      verifyMcpAccessToken(expired, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects tokens signed by an untrusted key", async () => {
    const forged = await signToken(
      { sub: "user-uuid-123", scope: "openid" },
      { key: wrongRsaPrivateKey }
    );

    await expect(
      verifyMcpAccessToken(forged, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects tokens with wrong issuer, missing sub, or missing exp", async () => {
    const wrongIssuer = await signToken(
      { sub: "user-uuid-123" },
      { issuer: "https://evil.example/auth/v1" }
    );
    await expect(
      verifyMcpAccessToken(wrongIssuer, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const missingSub = await signToken({ email: "a@b.com" });
    await expect(
      verifyMcpAccessToken(missingSub, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const missingExp = await signToken(
      { sub: "user-uuid-123" },
      { omitExp: true }
    );
    await expect(
      verifyMcpAccessToken(missingExp, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects valid tokens missing required OAuth scopes with FORBIDDEN", async () => {
    const token = await signToken({
      sub: "user-uuid-123",
      scope: "openid",
    });

    await expect(
      verifyMcpAccessToken(token, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
        requiredScopes: ["openid", "email"],
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("Stage C: Safe Sign-In Redirect Sanitization", () => {
  it("permits safe internal relative paths including OAuth consent query params", () => {
    expect(
      sanitizeNextPath("/oauth/consent?authorization_id=auth_12345678")
    ).toBe("/oauth/consent?authorization_id=auth_12345678");
    expect(sanitizeNextPath("/dashboard/products")).toBe("/dashboard/products");
    expect(sanitizeNextPath("/")).toBe("/");
  });

  it("rejects open redirects, encoded slashes, backslashes, traversal, and malformed encoding", () => {
    const unsafeInputs: unknown[] = [
      "https://evil.example/phish",
      "http://evil.example",
      "//evil.example/callback",
      "///evil.example/callback",
      "/\\evil.example",
      "%2f%2fevil.example",
      "/%2f%2fevil.example",
      "/%2F%2Fevil.example",
      "/%2f/evil.example",
      "/%252f%252fevil.example",
      "/%5cevil.example",
      "/%255cevil.example",
      "/%2e%2e/admin",
      "/%252e%252e/admin",
      "/auth/../oauth/consent?authorization_id=auth_12345678",
      "/%E0%A4%A",
      "/%ZZ",
      "/oauth/consent?bad=%ZZ",
      "javascript:alert(1)",
      "/oauth/consent\r\nSet-Cookie: bad=1",
      "",
      null,
      undefined,
      "relative/path",
    ];

    for (const input of unsafeInputs) {
      expect(sanitizeNextPath(input), `Expected fallback for ${String(input)}`).toBe("/");
    }
  });
});

describe("Stage C: Founder Identity Resolution", () => {
  it("resolves verified OAuth token to existing active NaijaLaunches founder profile", async () => {
    const token = await signToken({
      sub: "founder-1",
      email: "ada@naija.dev",
      client_id: TEST_CLIENT_ID,
    });
    const req = new Request("http://localhost:3000/api/mcp", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const client = mockProfileClient({
      data: {
        id: "founder-1",
        username: "ada_dev",
        display_name: "Ada Dev",
        role: "founder",
        account_status: "active",
      },
      error: null,
    });

    const ctx = await resolveAuthenticatedFounder(req, {
      issuer: TEST_ISSUER,
      keyResolver: rsaPublicKey,
      requireOAuthClient: true,
      bearerClientFactory: () => client,
    });

    expect(ctx.userId).toBe("founder-1");
    expect(ctx.clientId).toBe(TEST_CLIENT_ID);
    expect(ctx.username).toBe("ada_dev");
    expect(ctx.role).toBe("founder");
    expect(ctx.accountStatus).toBe("active");
    expect(ctx.supabase).toBe(client);
  });

  it("rejects suspended accounts with FORBIDDEN", async () => {
    const token = await signToken({
      sub: "founder-2",
      client_id: TEST_CLIENT_ID,
    });
    const req = new Request("http://localhost:3000/api/mcp", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const client = mockProfileClient({
      data: {
        id: "founder-2",
        username: "banned_user",
        display_name: "Banned User",
        role: "founder",
        account_status: "suspended",
      },
      error: null,
    });

    await expect(
      resolveAuthenticatedFounder(req, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
        requireOAuthClient: true,
        bearerClientFactory: () => client,
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects tokens with no matching profile", async () => {
    const token = await signToken({
      sub: "ghost-user",
      client_id: TEST_CLIENT_ID,
    });
    const req = new Request("http://localhost:3000/api/mcp", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const client = mockProfileClient({ data: null, error: null });

    await expect(
      resolveAuthenticatedFounder(req, {
        issuer: TEST_ISSUER,
        keyResolver: rsaPublicKey,
        requireOAuthClient: true,
        bearerClientFactory: () => client,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("Stage C: Protected Resource Metadata (RFC 9728)", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("builds RFC 9728 WWW-Authenticate header", () => {
    expect(buildWwwAuthenticateHeader("https://naijalaunches.vercel.app")).toBe(
      'Bearer resource_metadata="https://naijalaunches.vercel.app/.well-known/oauth-protected-resource"'
    );
  });

  it("returns OAuth 2.1 Protected Resource Metadata with origin-aware CORS", async () => {
    delete process.env.MCP_ENABLED;
    process.env.NEXT_PUBLIC_SITE_URL = "https://naijalaunches.vercel.app";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://projectref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

    const res = await metadataGet(
      new Request(
        "https://naijalaunches.vercel.app/.well-known/oauth-protected-resource",
        {
          headers: { Origin: "https://naijalaunches.vercel.app" },
        }
      )
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe(
      "https://naijalaunches.vercel.app"
    );
    expect(res.headers.get("vary")).toContain("Origin");

    const json = (await res.json()) as {
      resource: string;
      authorization_servers: string[];
      scopes_supported: string[];
      bearer_methods_supported: string[];
    };
    expect(json.resource).toBe("https://naijalaunches.vercel.app/api/mcp");
    expect(json.authorization_servers).toEqual([TEST_ISSUER]);
    expect(json.scopes_supported).toEqual(["openid", "profile", "email"]);
    expect(json.bearer_methods_supported).toEqual(["header"]);
  });

  it("rejects untrusted origins and returns 503 when disabled", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://naijalaunches.vercel.app";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://projectref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

    const badGet = await metadataGet(
      new Request(
        "https://naijalaunches.vercel.app/.well-known/oauth-protected-resource",
        { headers: { Origin: "https://evil.example" } }
      )
    );
    expect(badGet.status).toBe(403);

    const badOptions = await metadataOptions(
      new Request(
        "https://naijalaunches.vercel.app/.well-known/oauth-protected-resource",
        { method: "OPTIONS", headers: { Origin: "https://evil.example" } }
      )
    );
    expect(badOptions.status).toBe(403);

    process.env.MCP_ENABLED = "false";
    const disabled = await metadataGet(
      new Request(
        "https://naijalaunches.vercel.app/.well-known/oauth-protected-resource"
      )
    );
    expect(disabled.status).toBe(503);
  });
});
