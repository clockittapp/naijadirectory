import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DELETE as mcpDelete,
  GET as mcpGet,
  OPTIONS as mcpOptions,
  POST as mcpPost,
} from "@/app/api/mcp/route";
import {
  createInMemoryRateLimiter,
  resetMcpRateLimiter,
  setMcpRateLimiter,
} from "@/lib/mcp/rate-limit";
import { validateMcpOrigin } from "@/lib/mcp/security";
import { handleGetProduct, handleListCategories } from "@/lib/mcp/tools/public";

function createQueryChain(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = {};
  const self = () => chain;
  chain.select = vi.fn(self);
  chain.eq = vi.fn(self);
  chain.order = vi.fn(self);
  chain.limit = vi.fn(self);
  chain.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve(result).then(resolve);
  return chain;
}

function mcpPostRequest(
  headers: Record<string, string> = {},
  body: unknown = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list",
    params: {},
  }
) {
  return new Request("http://localhost:3000/api/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("MCP Origin Validation & CORS Hardening", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    resetMcpRateLimiter();
  });

  it("allows server-to-server requests with no Origin header without wildcard CORS", async () => {
    delete process.env.MCP_ENABLED;
    const res = await mcpPost(mcpPostRequest());

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
    expect(res.headers.get("vary")).toContain("Origin");
  });

  it("allows canonical app origin, exact VERCEL_URL, and MCP_ALLOWED_ORIGINS", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://naijalaunches.vercel.app";
    process.env.VERCEL_URL = "naijalaunches-git-feat-mcp-team.vercel.app";
    process.env.MCP_ALLOWED_ORIGINS = "https://inspector.example.org";

    for (const origin of [
      "https://naijalaunches.vercel.app",
      "https://naijalaunches-git-feat-mcp-team.vercel.app",
      "https://inspector.example.org",
    ]) {
      const res = await mcpPost(mcpPostRequest({ Origin: origin }));
      expect(res.status).toBe(200);
      expect(res.headers.get("access-control-allow-origin")).toBe(origin);
      expect(res.headers.get("access-control-allow-origin")).not.toBe("*");
      expect(res.headers.get("vary")).toContain("Origin");
    }
  });

  it("rejects untrusted origins including arbitrary *.vercel.app subdomains with HTTP 403", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://naijalaunches.vercel.app";
    process.env.VERCEL_URL = "naijalaunches-preview-123.vercel.app";

    for (const badOrigin of [
      "https://evil.example",
      "https://attacker-clone.vercel.app",
      "not-a-valid-origin",
    ]) {
      const res = await mcpPost(mcpPostRequest({ Origin: badOrigin }));
      expect(res.status).toBe(403);
      expect(res.headers.get("access-control-allow-origin")).toBeNull();
      expect(res.headers.get("vary")).toContain("Origin");
    }
  });

  it("allows localhost only outside production", () => {
    const req = new Request("http://localhost:3000/api/mcp", {
      headers: { Origin: "http://localhost:6274" },
    });

    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    expect(validateMcpOrigin(req)).toEqual({
      allowed: true,
      corsOrigin: "http://localhost:6274",
    });

    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    expect(validateMcpOrigin(req)).toEqual({
      allowed: false,
      corsOrigin: null,
    });
  });

  it("applies Origin protection to OPTIONS preflight, GET, and DELETE", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://naijalaunches.vercel.app";

    const okPreflight = await mcpOptions(
      new Request("https://naijalaunches.vercel.app/api/mcp", {
        method: "OPTIONS",
        headers: { Origin: "https://naijalaunches.vercel.app" },
      })
    );
    expect(okPreflight.status).toBe(204);
    expect(okPreflight.headers.get("access-control-allow-origin")).toBe(
      "https://naijalaunches.vercel.app"
    );
    expect(okPreflight.headers.get("vary")).toContain("Origin");

    const badPreflight = await mcpOptions(
      new Request("https://naijalaunches.vercel.app/api/mcp", {
        method: "OPTIONS",
        headers: { Origin: "https://evil.example" },
      })
    );
    expect(badPreflight.status).toBe(403);

    const badGet = await mcpGet(
      new Request("https://naijalaunches.vercel.app/api/mcp", {
        method: "GET",
        headers: { Origin: "https://evil.example" },
      })
    );
    expect(badGet.status).toBe(403);

    const badDelete = await mcpDelete(
      new Request("https://naijalaunches.vercel.app/api/mcp", {
        method: "DELETE",
        headers: { Origin: "https://evil.example" },
      })
    );
    expect(badDelete.status).toBe(403);
  });
});

describe("MCP Rate Limiting", () => {
  afterEach(() => {
    resetMcpRateLimiter();
  });

  it("returns HTTP 429 and Retry-After when limit is exceeded", async () => {
    setMcpRateLimiter(
      createInMemoryRateLimiter({ windowMs: 60_000, maxRequests: 2 })
    );

    const headers = { "x-forwarded-for": "203.0.113.10" };
    expect((await mcpPost(mcpPostRequest(headers))).status).toBe(200);
    expect((await mcpPost(mcpPostRequest(headers))).status).toBe(200);

    const blocked = await mcpPost(mcpPostRequest(headers));
    expect(blocked.status).toBe(429);
    const retryAfter = Number(blocked.headers.get("retry-after"));
    expect(Number.isFinite(retryAfter)).toBe(true);
    expect(retryAfter).toBeGreaterThanOrEqual(1);

    const json = (await blocked.json()) as { ok: boolean; code: string };
    expect(json).toMatchObject({ ok: false, code: "RATE_LIMITED" });
  });
});

describe("MCP Public Response Hardening", () => {
  it("caps list_categories results at 100 items", async () => {
    const many = Array.from({ length: 135 }, (_, i) => ({
      id: `cat-${i}`,
      name: `Category ${i}`,
      slug: `category-${i}`,
      description: null,
      icon: null,
      sort_order: i,
    }));
    const client = {
      from: vi.fn(() => createQueryChain({ data: many, error: null })),
    } as unknown as SupabaseClient;

    const res = await handleListCategories(client);
    expect(res.categories).toHaveLength(100);
  });

  it("defensively caps oversized product descriptions", async () => {
    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: [
            {
              id: "prod-1",
              name: "LongDescApp",
              slug: "long-desc-app",
              tagline: "T".repeat(300),
              short_description: "S".repeat(600),
              full_description: "F".repeat(9000),
              website_url: "https://longdesc.ng",
              logo_url: null,
              pricing_model: "free",
              platforms: ["web"],
              availability_status: "live",
              nigerian_connection_type: "nigerian_built",
              nigerian_connection_description: "C".repeat(1200),
              verification_status: "verified",
              publication_status: "published",
              is_featured: false,
              published_at: "2026-01-01T00:00:00Z",
              updated_at: "2026-01-01T00:00:00Z",
              categories: { name: "SaaS", slug: "saas" },
              product_votes: [{ count: 1 }],
            },
          ],
          error: null,
        })
      ),
    } as unknown as SupabaseClient;

    const res = await handleGetProduct({ slug: "long-desc-app" }, client);
    expect(res.product.tagline.length).toBeLessThanOrEqual(140);
    expect(res.product.short_description.length).toBeLessThanOrEqual(300);
    expect(res.product.full_description.length).toBeLessThanOrEqual(4000);
    expect(
      res.product.nigerian_connection_description.length
    ).toBeLessThanOrEqual(600);
  });
});
