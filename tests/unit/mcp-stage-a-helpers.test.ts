import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getMcpProtectedResourceMetadataUrl,
  getMcpResourceUrl,
  getSupabaseAuthIssuer,
  isMcpEnabled,
} from "@/lib/mcp/config";
import { McpSafeError, toSafeMcpError } from "@/lib/mcp/errors";
import {
  createSupabaseBearerClient,
  createSupabasePublicClient,
} from "@/lib/supabase/bearer";
import {
  fetchPublishedCatalog,
  getActiveCategories,
  getPublishedProductBySlug,
  searchDirectoryProducts,
} from "@/modules/products/queries";
import {
  checkDuplicateCanonicalDomain,
  checkOwnPendingDuplicate,
  createFounderSubmission,
  getUserSubmissions,
} from "@/modules/submissions/service";

function createQueryChain(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = {};
  const self = () => chain;
  chain.select = vi.fn(self);
  chain.eq = vi.fn(self);
  chain.in = vi.fn(self);
  chain.order = vi.fn(self);
  chain.limit = vi.fn(self);
  chain.insert = vi.fn(self);
  chain.maybeSingle = vi.fn(async () => result);
  chain.single = vi.fn(async () => result);
  chain.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve(result).then(resolve);
  return chain;
}

function mockClient(tableHandler: (table: string) => Record<string, unknown>) {
  return {
    from: vi.fn((table: string) => tableHandler(table)),
  } as unknown as SupabaseClient;
}

describe("MCP Config Helpers", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("supports runtime MCP_ENABLED kill switch", () => {
    delete process.env.MCP_ENABLED;
    expect(isMcpEnabled()).toBe(true);

    process.env.MCP_ENABLED = "false";
    expect(isMcpEnabled()).toBe(false);

    process.env.MCP_ENABLED = "0";
    expect(isMcpEnabled()).toBe(false);

    process.env.MCP_ENABLED = "true";
    expect(isMcpEnabled()).toBe(true);
  });

  it("builds resource and metadata URLs without double slashes", () => {
    expect(getMcpResourceUrl("https://preview.vercel.app/")).toBe(
      "https://preview.vercel.app/api/mcp"
    );
    expect(
      getMcpProtectedResourceMetadataUrl("https://naijalaunches.com///")
    ).toBe("https://naijalaunches.com/.well-known/oauth-protected-resource");
  });

  it("derives Supabase Auth issuer when env vars are configured", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc123.supabase.co/";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
    expect(getSupabaseAuthIssuer()).toBe("https://abc123.supabase.co/auth/v1");

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
    expect(getSupabaseAuthIssuer()).toBeNull();
  });
});

describe("MCP Safe Error Formatting", () => {
  it("preserves explicit safe error code and message", () => {
    const safe = toSafeMcpError(
      new McpSafeError("UNAUTHORIZED", "Bearer token expired.")
    );
    expect(safe).toEqual({
      ok: false,
      code: "UNAUTHORIZED",
      message: "Bearer token expired.",
    });
  });

  it("masks unknown internal errors without leaking secrets or stack traces", () => {
    const safe = toSafeMcpError(
      new Error("FATAL: password authentication failed for postgres")
    );
    expect(safe).toEqual({
      ok: false,
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred while processing the request.",
    });
  });
});

describe("Supabase Bearer & Public Clients", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("rejects empty Bearer tokens", () => {
    expect(() => createSupabaseBearerClient("   ")).toThrow(
      "A non-empty Bearer access token is required."
    );
  });

  it("returns null when Supabase env is not configured", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "placeholder";
    expect(createSupabasePublicClient()).toBeNull();
    expect(createSupabaseBearerClient("jwt.token.here")).toBeNull();
  });

  it("creates stateless public and bearer clients when env is configured", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc123.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";

    const publicClient = createSupabasePublicClient();
    const bearerClient = createSupabaseBearerClient("jwt.token.here");

    expect(publicClient).not.toBeNull();
    expect(bearerClient).not.toBeNull();
  });
});

describe("Directory Queries with Explicit Client", () => {
  it("does not fall back to dev preview categories when explicit client returns empty or errors", async () => {
    const emptyClient = mockClient(() =>
      createQueryChain({ data: [], error: null })
    );
    expect(await getActiveCategories(emptyClient)).toEqual([]);

    const errorClient = mockClient(() =>
      createQueryChain({ data: null, error: { message: "connection failed" } })
    );
    expect(await getActiveCategories(errorClient)).toEqual([]);
  });

  it("does not fall back to dev preview products when explicit client fails in fetchPublishedCatalog", async () => {
    const errorClient = mockClient(() =>
      createQueryChain({ data: null, error: { message: "connection failed" } })
    );
    expect(await fetchPublishedCatalog(errorClient)).toEqual([]);

    const emptyClient = mockClient(() =>
      createQueryChain({ data: [], error: null })
    );
    expect(await fetchPublishedCatalog(emptyClient)).toEqual([]);
  });

  it("uses the explicit client for search and slug lookup", async () => {
    const sampleRow = {
      id: "prod-1",
      name: "Paystack",
      slug: "paystack",
      tagline: "Modern online payments for Africa.",
      short_description: "Accept payments reliably.",
      full_description: "Full payment infrastructure.",
      website_url: "https://paystack.com",
      logo_url: null,
      pricing_model: "freemium",
      platforms: ["web", "api"],
      availability_status: "live",
      nigerian_connection_type: "nigerian_founded",
      nigerian_connection_description: "Founded in Lagos.",
      verification_status: "verified",
      publication_status: "published",
      is_featured: true,
      published_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-02T00:00:00Z",
      categories: { name: "Fintech", slug: "fintech" },
      product_votes: [{ count: 12 }],
    };

    const client = mockClient(() =>
      createQueryChain({ data: [sampleRow], error: null })
    );

    const search = await searchDirectoryProducts({ q: "payments" }, client);
    expect(search.total).toBe(1);
    expect(search.items[0]?.slug).toBe("paystack");

    const detail = await getPublishedProductBySlug("paystack", client);
    expect(detail.product?.name).toBe("Paystack");
    expect(detail.related).toEqual([]);
  });
});

describe("Submission Services with Explicit Client", () => {
  const validInput = {
    name: "NairaFlow",
    tagline: "Automated treasury and invoicing for Nigerian startups.",
    websiteUrl: "https://www.nairaflow.ng/",
    shortDescription: "Manage Naira and USD invoicing, payouts, and receipts.",
    fullDescription:
      "NairaFlow is a Nigerian-built financial operations platform designed for SaaS teams and agencies.",
    primaryCategoryId: "cat-fintech",
    pricingModel: "freemium" as const,
    platforms: ["web" as const, "api" as const],
    availabilityStatus: "live" as const,
    nigerianConnectionType: "nigerian_founded" as const,
    nigerianConnectionDescription: "Founded and engineered in Lagos, Nigeria.",
    confirmedPublishable: true as const,
    declaredAuthorized: true as const,
  };

  it("checks duplicate canonical domain using the explicit client", async () => {
    const client = mockClient(() =>
      createQueryChain({
        data: { name: "NairaFlow", slug: "nairaflow" },
        error: null,
      })
    );
    const result = await checkDuplicateCanonicalDomain("nairaflow.ng", client);
    expect(result).toEqual({
      exists: true,
      existingName: "NairaFlow",
      existingSlug: "nairaflow",
    });
  });

  it("scopes pending duplicate checks to submitted_by = userId", async () => {
    const chain = createQueryChain({
      data: { id: "sub-123", status: "pending" },
      error: null,
    });
    const client = mockClient(() => chain);

    const match = await checkOwnPendingDuplicate(
      "user-1",
      "nairaflow.ng",
      client
    );
    expect(match).toEqual({
      exists: true,
      submissionId: "sub-123",
      status: "pending",
    });
    expect(chain.eq).toHaveBeenCalledWith("submitted_by", "user-1");
    expect(chain.eq).toHaveBeenCalledWith(
      "submitted_payload->>canonicalDomain",
      "nairaflow.ng"
    );
  });

  it("blocks suspended accounts from creating founder submissions", async () => {
    const client = mockClient((table) => {
      if (table === "profiles") {
        return createQueryChain({
          data: { account_status: "suspended" },
          error: null,
        });
      }
      return createQueryChain({ data: null, error: null });
    });

    const result = await createFounderSubmission("user-1", validInput, client);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("suspended");
  });

  it("creates a pending founder submission with duplicate warning using explicit client", async () => {
    const client = mockClient((table) => {
      if (table === "profiles") {
        return createQueryChain({
          data: { account_status: "active" },
          error: null,
        });
      }
      if (table === "products") {
        return createQueryChain({
          data: { name: "NairaFlow", slug: "nairaflow" },
          error: null,
        });
      }
      return createQueryChain({ data: { id: "sub-999" }, error: null });
    });

    const result = await createFounderSubmission("user-1", validInput, client);
    expect(result.ok).toBe(true);
    expect(result.submissionId).toBe("sub-999");
    expect(result.duplicateWarning).toContain("nairaflow.ng");
  });

  it("retrieves user submissions scoped by userId using explicit client", async () => {
    const chain = createQueryChain({
      data: [{ id: "sub-1", status: "pending" }],
      error: null,
    });
    const client = mockClient(() => chain);

    const rows = await getUserSubmissions("user-1", client);
    expect(rows).toHaveLength(1);
    expect(chain.eq).toHaveBeenCalledWith("submitted_by", "user-1");
  });
});
