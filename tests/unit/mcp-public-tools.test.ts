import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DELETE as mcpDelete,
  GET as mcpGet,
  OPTIONS as mcpOptions,
  POST as mcpPost,
} from "@/app/api/mcp/route";
import {
  handleGetProduct,
  handleGetSubmissionRequirements,
  handleListCategories,
  handleSearchProducts,
} from "@/lib/mcp/tools/public";
import { founderSubmissionSchema } from "@/lib/validation/submissions";

function createQueryChain(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = {};
  const self = () => chain;
  chain.select = vi.fn(self);
  chain.eq = vi.fn(self);
  chain.in = vi.fn(self);
  chain.order = vi.fn(self);
  chain.limit = vi.fn(self);
  chain.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve(result).then(resolve);
  return chain;
}

function makeProductRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "prod-1",
    name: "Paystack",
    slug: "paystack",
    tagline: "Modern online payments for Africa.",
    short_description: "Accept payments reliably across Africa.",
    full_description: "Full payment infrastructure for Nigerian businesses.",
    website_url: "https://paystack.com",
    logo_url: "https://paystack.com/logo.png",
    pricing_model: "freemium",
    platforms: ["web", "api"],
    availability_status: "live",
    nigerian_connection_type: "nigerian_founded",
    nigerian_connection_description: "Founded in Lagos, Nigeria.",
    verification_status: "verified",
    publication_status: "published",
    is_featured: true,
    published_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-02T00:00:00Z",
    categories: { name: "Fintech", slug: "fintech" },
    product_votes: [{ count: 42 }],
    // Private/internal fields that must never leak out of MCP tools:
    submitted_by: "private-user-uuid",
    founder_email: "secret@founder.ng",
    ...overrides,
  };
}

describe("Stage B Tool 1: get_submission_requirements", () => {
  it("matches founderSubmissionSchema required and optional fields", async () => {
    const data = await handleGetSubmissionRequirements();

    expect(data.workflow.requiresAccount).toBe(true);
    expect(data.workflow.autoPublish).toBe(false);
    expect(data.workflow.initialStatus).toBe("pending");
    expect(data.workflow.submissionType).toBe("founder");

    const schemaKeys = Object.keys(founderSubmissionSchema.shape).sort();
    const reportedKeys = [
      ...data.requiredFields.map((f) => f.name),
      ...data.optionalFields.map((f) => f.name),
    ].sort();

    expect(reportedKeys).toEqual(schemaKeys);
  });
});

describe("Stage B Tool 2: list_categories", () => {
  it("returns active categories with public-only fields", async () => {
    const fromMock = vi.fn(() =>
      createQueryChain({
        data: [
          {
            id: "cat-1",
            name: "Fintech",
            slug: "fintech",
            description: "Payments and banking",
            icon: "wallet",
            sort_order: 1,
            internal_note: "should-not-leak",
          },
        ],
        error: null,
      })
    );
    const client = { from: fromMock } as unknown as SupabaseClient;

    const res = await handleListCategories(client);
    expect(res.ok).toBe(true);
    expect(res.categories).toEqual([
      {
        id: "cat-1",
        name: "Fintech",
        slug: "fintech",
        description: "Payments and banking",
        icon: "wallet",
        sort_order: 1,
      },
    ]);
    expect(fromMock).toHaveBeenCalledWith("categories");
  });

  it("returns empty array on DB error without leaking raw errors or preview data", async () => {
    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: null,
          error: { message: "relation categories permission denied" },
        })
      ),
    } as unknown as SupabaseClient;

    const res = await handleListCategories(client);
    expect(res).toEqual({ ok: true, categories: [] });
  });

  it("throws safe SERVICE_UNAVAILABLE error when client is null", async () => {
    await expect(handleListCategories(null)).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
    });
  });
});

describe("Stage B Tool 3: search_products", () => {
  it("returns only published products and strips private/internal fields", async () => {
    const fromMock = vi.fn(() =>
      createQueryChain({
        data: [
          makeProductRow(),
          makeProductRow({
            id: "draft-2",
            name: "Secret Unreleased App",
            slug: "secret-unreleased-app",
            publication_status: "draft",
          }),
          makeProductRow({
            id: "pending-3",
            name: "Pending Review App",
            slug: "pending-review-app",
            publication_status: "pending",
          }),
        ],
        error: null,
      })
    );
    const client = { from: fromMock } as unknown as SupabaseClient;

    const res = await handleSearchProducts({}, client);
    expect(res.ok).toBe(true);
    expect(res.total).toBe(1);
    expect(res.items[0]?.slug).toBe("paystack");
    expect(res.items[0]).not.toHaveProperty("submitted_by");
    expect(res.items[0]).not.toHaveProperty("founder_email");
    expect(res.items[0]).not.toHaveProperty("source");
    expect(fromMock).toHaveBeenCalledWith("products");
    expect(fromMock).not.toHaveBeenCalledWith("product_submissions");
    expect(fromMock).not.toHaveBeenCalledWith("profiles");
    expect(fromMock).not.toHaveBeenCalledWith("audit_logs");
  });

  it("rejects invalid search parameters and oversized pageSize", async () => {
    const client = {
      from: vi.fn(() => createQueryChain({ data: [], error: null })),
    } as unknown as SupabaseClient;

    await expect(
      handleSearchProducts({ pageSize: 100 }, client)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      handleSearchProducts(
        { pricing: "enterprise" as "free" },
        client
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("returns empty results cleanly on DB failure", async () => {
    const client = {
      from: vi.fn(() =>
        createQueryChain({ data: null, error: { message: "DB timeout" } })
      ),
    } as unknown as SupabaseClient;

    const res = await handleSearchProducts({ q: "pay" }, client);
    expect(res).toMatchObject({ ok: true, items: [], total: 0 });
  });
});

describe("Stage B Tool 4: get_product", () => {
  it("returns published product details and related published products", async () => {
    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: [
            makeProductRow(),
            makeProductRow({
              id: "prod-2",
              name: "Flutterwave",
              slug: "flutterwave",
            }),
            makeProductRow({
              id: "prod-3",
              name: "Hidden Competitor",
              slug: "hidden-competitor",
              publication_status: "suspended",
            }),
          ],
          error: null,
        })
      ),
    } as unknown as SupabaseClient;

    const res = await handleGetProduct({ slug: "paystack" }, client);
    expect(res.ok).toBe(true);
    expect(res.product.slug).toBe("paystack");
    expect(res.product).not.toHaveProperty("submitted_by");
    expect(res.product).not.toHaveProperty("founder_email");
    expect(res.related.map((r) => r.slug)).toEqual(["flutterwave"]);
  });

  it("returns NOT_FOUND for unpublished or missing products", async () => {
    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: [
            makeProductRow({
              id: "draft-1",
              slug: "secret-draft",
              publication_status: "draft",
            }),
          ],
          error: null,
        })
      ),
    } as unknown as SupabaseClient;

    await expect(
      handleGetProduct({ slug: "secret-draft" }, client)
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects malformed or traversal-like slugs", async () => {
    const client = {
      from: vi.fn(() => createQueryChain({ data: [], error: null })),
    } as unknown as SupabaseClient;

    await expect(
      handleGetProduct({ slug: "../etc/passwd" }, client)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      handleGetProduct({ slug: "Bad Slug!" }, client)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("MCP HTTP Route Integration (/api/mcp)", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  function mcpRequest(body: unknown) {
    return new Request("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify(body),
    });
  }

  it("initializes and lists the 4 public tools plus 4 Stage D submission tools", async () => {
    delete process.env.MCP_ENABLED;

    const initRes = await mcpPost(
      mcpRequest({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "vitest", version: "1.0.0" },
        },
      })
    );
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as {
      result?: { serverInfo?: { name?: string } };
    };
    expect(initJson.result?.serverInfo?.name).toBe("naijalaunches");

    const listRes = await mcpPost(
      mcpRequest({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {},
      })
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      result?: { tools?: { name: string }[] };
    };
    const toolNames = (listJson.result?.tools ?? []).map((t) => t.name).sort();
    expect(toolNames).toEqual([
      "check_duplicate_product",
      "get_product",
      "get_submission_requirements",
      "get_submission_status",
      "list_categories",
      "prepare_product_submission",
      "search_products",
      "submit_product",
    ]);
  });

  it("executes get_submission_requirements via JSON-RPC tools/call", async () => {
    delete process.env.MCP_ENABLED;

    const res = await mcpPost(
      mcpRequest({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "get_submission_requirements",
          arguments: {},
        },
      })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      result?: { content?: { type: string; text: string }[]; isError?: boolean };
    };
    expect(json.result?.isError).toBe(false);
    const payload = JSON.parse(json.result?.content?.[0]?.text ?? "{}");
    expect(payload.workflow?.autoPublish).toBe(false);
    expect(payload.requiredFields?.length).toBeGreaterThan(0);
  });

  it("returns 503 when MCP_ENABLED=false and handles GET/DELETE/OPTIONS cleanly", async () => {
    process.env.MCP_ENABLED = "false";
    const disabledRes = await mcpPost(
      mcpRequest({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} })
    );
    expect(disabledRes.status).toBe(503);

    delete process.env.MCP_ENABLED;
    expect(
      (
        await mcpGet(
          new Request("http://localhost:3000/api/mcp", { method: "GET" })
        )
      ).status
    ).toBe(405);
    expect(
      (
        await mcpDelete(
          new Request("http://localhost:3000/api/mcp", { method: "DELETE" })
        )
      ).status
    ).toBe(405);
    expect(
      (
        await mcpOptions(
          new Request("http://localhost:3000/api/mcp", { method: "OPTIONS" })
        )
      ).status
    ).toBe(204);
  });
});
