import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmDraftSubmissionForUser } from "@/app/dashboard/products/confirm/[id]/actions";
import { POST as mcpPost } from "@/app/api/mcp/route";
import type { AuthenticatedFounderContext } from "@/lib/mcp/auth";
import {
  buildBrowserConfirmationUrl,
  computeSubmissionPayloadHash,
  createConfirmationMetadata,
} from "@/lib/mcp/confirmation";
import { createInMemoryRateLimiter } from "@/lib/mcp/rate-limit";
import {
  checkOwnPendingDuplicate,
  createFounderSubmission,
} from "@/modules/submissions/service";
import {
  handleCheckDuplicateProduct,
  handleGetSubmissionStatus,
  handlePrepareProductSubmission,
  handleSubmitProduct,
  resetToolRateLimiters,
  setToolRateLimiters,
} from "@/lib/mcp/tools/submissions";

const FOUNDER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_FOUNDER_ID = "22222222-2222-4222-8222-222222222222";
const CLIENT_ID_A = "9a8b7c6d-5e4f-4a2b-9c0d-9e8f7a6b5c4d";
const CLIENT_ID_B = "12345678-1234-4123-8123-123456789abc";
const SUBMISSION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const VALID_INPUT = {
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

function createQueryChain(result: { data: unknown; error: unknown }) {
  const chain: Record<string, unknown> = {};
  const self = () => chain;
  chain.select = vi.fn(self);
  chain.eq = vi.fn(self);
  chain.in = vi.fn(self);
  chain.order = vi.fn(self);
  chain.limit = vi.fn(self);
  chain.insert = vi.fn(self);
  chain.update = vi.fn(self);
  chain.maybeSingle = vi.fn(async () => result);
  chain.single = vi.fn(async () => result);
  chain.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve(result).then(resolve);
  return chain;
}

function makeFounderContext(
  supabase: SupabaseClient,
  overrides: Partial<AuthenticatedFounderContext> = {}
): AuthenticatedFounderContext {
  return {
    accessToken: "mock.jwt.token",
    userId: FOUNDER_ID,
    email: "ada@nairaflow.ng",
    clientId: CLIENT_ID_A,
    scopes: ["openid", "profile"],
    expiresAt: Math.floor(Date.now() / 1000) + 3600,
    issuer: "https://projectref.supabase.co/auth/v1",
    username: "ada_dev",
    displayName: "Ada Dev",
    role: "founder",
    accountStatus: "active",
    supabase,
    ...overrides,
  };
}

function makeDraftPayload(overrides: Record<string, unknown> = {}) {
  const basePayload: Record<string, unknown> = {
    ...VALID_INPUT,
    websiteUrl: "https://nairaflow.ng",
    canonicalDomain: "nairaflow.ng",
    suggestedSlug: "nairaflow",
    duplicateDetected: false,
    duplicateProductSlug: null,
  };
  const mcpConfirmation = createConfirmationMetadata({
    oauthClientId: CLIENT_ID_A,
    payload: basePayload,
    nowMs: Date.now(),
  });
  return {
    ...basePayload,
    mcpConfirmation,
    ...overrides,
  };
}

describe("Stage D: Authentication & OAuth Enforcement", () => {
  afterEach(() => {
    resetToolRateLimiters();
  });

  it("rejects malformed Authorization header on /api/mcp with 401 and WWW-Authenticate", async () => {
    const res = await mcpPost(
      new Request("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Basic invalid",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      })
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain(
      "Bearer resource_metadata="
    );
  });

  it("rejects unauthenticated or non-OAuth callers on protected founder tools", async () => {
    await expect(
      handlePrepareProductSubmission(VALID_INPUT, { founderContext: null })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const dummyClient = { from: vi.fn() } as unknown as SupabaseClient;
    const noClientCtx = makeFounderContext(dummyClient, { clientId: null });
    await expect(
      handlePrepareProductSubmission(VALID_INPUT, {
        founderContext: noClientCtx,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const suspendedCtx = makeFounderContext(dummyClient, {
      accountStatus: "suspended",
    });
    await expect(
      handleSubmitProduct(
        { submissionId: SUBMISSION_ID },
        { founderContext: suspendedCtx }
      )
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("Stage D: check_duplicate_product", () => {
  afterEach(() => {
    resetToolRateLimiters();
  });

  it("returns published matches only for unauthenticated requests and never queries product_submissions", async () => {
    const fromMock = vi.fn(() =>
      createQueryChain({
        data: { name: "NairaFlow", slug: "nairaflow" },
        error: null,
      })
    );
    const publicClient = { from: fromMock } as unknown as SupabaseClient;

    const res = await handleCheckDuplicateProduct(
      { websiteUrl: "https://www.nairaflow.ng/" },
      { publicClient, founderContext: null }
    );

    expect(res.canonicalDomain).toBe("nairaflow.ng");
    expect(res.publishedMatch).toEqual({
      exists: true,
      name: "NairaFlow",
      slug: "nairaflow",
    });
    expect(res.ownPendingMatch).toEqual({ exists: false });
    expect(fromMock).toHaveBeenCalledWith("products");
    expect(fromMock).not.toHaveBeenCalledWith("product_submissions");
  });

  it("includes only the caller's own active pending match when authenticated", async () => {
    const submissionsChain = createQueryChain({
      data: { id: SUBMISSION_ID, status: "pending" },
      error: null,
    });
    const client = {
      from: vi.fn((table: string) => {
        if (table === "products") {
          return createQueryChain({ data: null, error: null });
        }
        return submissionsChain;
      }),
    } as unknown as SupabaseClient;

    const res = await handleCheckDuplicateProduct(
      { websiteUrl: "https://nairaflow.ng" },
      { founderContext: makeFounderContext(client) }
    );

    expect(res.publishedMatch).toEqual({ exists: false });
    expect(res.ownPendingMatch).toEqual({
      exists: true,
      submissionId: SUBMISSION_ID,
      status: "pending",
    });
    expect(submissionsChain.eq).toHaveBeenCalledWith("submitted_by", FOUNDER_ID);
  });
});

describe("Stage D: prepare_product_submission", () => {
  afterEach(() => {
    resetToolRateLimiters();
  });

  it("blocks duplicate active submission for same founder and canonical domain", async () => {
    const client = {
      from: vi.fn((table: string) => {
        if (table === "product_submissions") {
          return createQueryChain({
            data: { id: SUBMISSION_ID, status: "under_review" },
            error: null,
          });
        }
        return createQueryChain({ data: null, error: null });
      }),
    } as unknown as SupabaseClient;

    await expect(
      handlePrepareProductSubmission(VALID_INPUT, {
        founderContext: makeFounderContext(client),
      })
    ).rejects.toMatchObject({ code: "DUPLICATE_PENDING" });
  });

  it("creates a draft submission with a secret-free browser confirmation URL", async () => {
    const client = {
      from: vi.fn((table: string) => {
        if (table === "product_submissions") {
          const chain: Record<string, unknown> = {};
          const self = () => chain;
          chain.select = vi.fn(self);
          chain.eq = vi.fn(self);
          chain.in = vi.fn(self);
          chain.order = vi.fn(self);
          chain.limit = vi.fn(self);
          chain.insert = vi.fn(self);
          chain.maybeSingle = vi.fn(async () => ({ data: null, error: null }));
          chain.single = vi.fn(async () => ({
            data: { id: SUBMISSION_ID },
            error: null,
          }));
          return chain;
        }
        return createQueryChain({ data: null, error: null });
      }),
    } as unknown as SupabaseClient;

    const res = await handlePrepareProductSubmission(VALID_INPUT, {
      founderContext: makeFounderContext(client),
    });

    expect(res.ok).toBe(true);
    expect(res.submissionId).toBe(SUBMISSION_ID);
    expect(res.status).toBe("draft");
    expect(res.humanApprovalRequired).toBe(true);
    expect(res.confirmationUrl).toBe(
      buildBrowserConfirmationUrl(SUBMISSION_ID)
    );
    expect(res.confirmationUrl).not.toContain("?");
    expect(res.confirmationUrl).not.toContain("token=");
  });

  it("rejects invalid submission fields", async () => {
    const client = { from: vi.fn() } as unknown as SupabaseClient;
    await expect(
      handlePrepareProductSubmission(
        { ...VALID_INPUT, name: "X" },
        { founderContext: makeFounderContext(client) }
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("Stage D: Browser Confirmation (Atomic draft -> pending)", () => {
  it("atomically transitions an owned, valid, unexpired draft to pending", async () => {
    const payload = makeDraftPayload();
    const updateChain = createQueryChain({
      data: { id: SUBMISSION_ID },
      error: null,
    });
    let selectCount = 0;

    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "profiles") {
          return createQueryChain({
            data: { account_status: "active" },
            error: null,
          });
        }
        if (table === "product_submissions") {
          return {
            ...updateChain,
            select: vi.fn(() => {
              selectCount += 1;
              if (selectCount === 1) {
                return createQueryChain({
                  data: {
                    id: SUBMISSION_ID,
                    submitted_by: FOUNDER_ID,
                    status: "draft",
                    submitted_payload: payload,
                  },
                  error: null,
                });
              }
              return createQueryChain({ data: null, error: null });
            }),
            update: vi.fn(() => updateChain),
          };
        }
        return createQueryChain({ data: null, error: null });
      }),
    } as unknown as SupabaseClient;

    const res = await confirmDraftSubmissionForUser({
      userId: FOUNDER_ID,
      submissionId: SUBMISSION_ID,
      supabase,
    });

    expect(res.ok).toBe(true);
    expect(res.submissionId).toBe(SUBMISSION_ID);
    expect(res.productName).toBe("NairaFlow");
  });

  it("rejects replay, expired, tampered, and cross-founder confirmations", async () => {
    const payload = makeDraftPayload();

    // Replay: status already pending
    const alreadyPending = {
      from: vi.fn((table: string) =>
        table === "profiles"
          ? createQueryChain({ data: { account_status: "active" }, error: null })
          : createQueryChain({
              data: {
                id: SUBMISSION_ID,
                submitted_by: FOUNDER_ID,
                status: "pending",
                submitted_payload: payload,
              },
              error: null,
            })
      ),
    } as unknown as SupabaseClient;

    const replayRes = await confirmDraftSubmissionForUser({
      userId: FOUNDER_ID,
      submissionId: SUBMISSION_ID,
      supabase: alreadyPending,
    });
    expect(replayRes.ok).toBe(false);

    // Expired confirmation window
    const expiredClient = {
      from: vi.fn((table: string) =>
        table === "profiles"
          ? createQueryChain({ data: { account_status: "active" }, error: null })
          : createQueryChain({
              data: {
                id: SUBMISSION_ID,
                submitted_by: FOUNDER_ID,
                status: "draft",
                submitted_payload: payload,
              },
              error: null,
            })
      ),
    } as unknown as SupabaseClient;

    const expiredRes = await confirmDraftSubmissionForUser({
      userId: FOUNDER_ID,
      submissionId: SUBMISSION_ID,
      supabase: expiredClient,
      nowMs: Date.now() + 20 * 60_000,
    });
    expect(expiredRes.ok).toBe(false);
    expect(expiredRes.error).toContain("expired");

    // Tampered payload
    const tamperedPayload = { ...payload, tagline: "Tampered tagline content!" };
    const tamperedClient = {
      from: vi.fn((table: string) =>
        table === "profiles"
          ? createQueryChain({ data: { account_status: "active" }, error: null })
          : createQueryChain({
              data: {
                id: SUBMISSION_ID,
                submitted_by: FOUNDER_ID,
                status: "draft",
                submitted_payload: tamperedPayload,
              },
              error: null,
            })
      ),
    } as unknown as SupabaseClient;

    const tamperedRes = await confirmDraftSubmissionForUser({
      userId: FOUNDER_ID,
      submissionId: SUBMISSION_ID,
      supabase: tamperedClient,
    });
    expect(tamperedRes.ok).toBe(false);
    expect(tamperedRes.error).toContain("integrity");

    // Cross-founder lookup returns null via RLS/eq
    const otherFounderClient = {
      from: vi.fn((table: string) =>
        table === "profiles"
          ? createQueryChain({ data: { account_status: "active" }, error: null })
          : createQueryChain({ data: null, error: null })
      ),
    } as unknown as SupabaseClient;

    const crossRes = await confirmDraftSubmissionForUser({
      userId: OTHER_FOUNDER_ID,
      submissionId: SUBMISSION_ID,
      supabase: otherFounderClient,
    });
    expect(crossRes.ok).toBe(false);
    expect(crossRes.error).toContain("not found");
  });
});

describe("Stage D: submit_product Verification", () => {
  afterEach(() => {
    resetToolRateLimiters();
  });

  it("refuses unconfirmed draft submissions so the AI cannot bypass browser confirmation", async () => {
    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: {
            id: SUBMISSION_ID,
            submitted_by: FOUNDER_ID,
            status: "draft",
            submitted_payload: makeDraftPayload(),
          },
          error: null,
        })
      ),
    } as unknown as SupabaseClient;

    await expect(
      handleSubmitProduct(
        { submissionId: SUBMISSION_ID },
        { founderContext: makeFounderContext(client) }
      )
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects cross-client confirmation access", async () => {
    const confirmedPayload = makeDraftPayload();
    confirmedPayload.mcpConfirmation = {
      ...(confirmedPayload.mcpConfirmation as ReturnType<
        typeof createConfirmationMetadata
      >),
      confirmedAt: new Date().toISOString(),
      confirmedByUserId: FOUNDER_ID,
      confirmedVia: "browser",
    };

    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: {
            id: SUBMISSION_ID,
            submitted_by: FOUNDER_ID,
            status: "pending",
            submitted_payload: confirmedPayload,
          },
          error: null,
        })
      ),
    } as unknown as SupabaseClient;

    await expect(
      handleSubmitProduct(
        { submissionId: SUBMISSION_ID },
        { founderContext: makeFounderContext(client, { clientId: CLIENT_ID_B }) }
      )
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("returns confirmed pending status for valid browser-confirmed submission", async () => {
    const base = makeDraftPayload();
    const confirmedAt = new Date().toISOString();
    const confirmedPayload = {
      ...base,
      mcpConfirmation: {
        ...(base.mcpConfirmation as ReturnType<typeof createConfirmationMetadata>),
        confirmedAt,
        confirmedByUserId: FOUNDER_ID,
        confirmedVia: "browser",
      },
    };
    expect(
      computeSubmissionPayloadHash(confirmedPayload)
    ).toBe(computeSubmissionPayloadHash(base));

    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: {
            id: SUBMISSION_ID,
            submitted_by: FOUNDER_ID,
            status: "pending",
            submitted_payload: confirmedPayload,
          },
          error: null,
        })
      ),
    } as unknown as SupabaseClient;

    const res = await handleSubmitProduct(
      { submissionId: SUBMISSION_ID },
      { founderContext: makeFounderContext(client) }
    );

    expect(res.ok).toBe(true);
    expect(res.status).toBe("pending");
    expect(res.confirmedAt).toBe(confirmedAt);
  });
});

describe("Stage D: get_submission_status & Rate Limits", () => {
  afterEach(() => {
    resetToolRateLimiters();
  });

  it("projects safe founder fields only and isolates other founders' submissions", async () => {
    const client = {
      from: vi.fn(() =>
        createQueryChain({
          data: [
            {
              id: SUBMISSION_ID,
              product_id: null,
              submitted_by: FOUNDER_ID,
              submission_type: "founder",
              status: "changes_requested",
              submitted_payload: {
                name: "NairaFlow",
                websiteUrl: "https://nairaflow.ng",
                canonicalDomain: "nairaflow.ng",
                flaggedForReview: true,
                flagReason: "Internal moderator flag",
              },
              review_notes: "Please clarify your Nigerian connection.",
              reviewed_by: "admin-secret-uuid",
              reviewed_at: "2026-12-24T10:00:00Z",
              created_at: "2026-12-24T09:00:00Z",
              updated_at: "2026-12-24T10:00:00Z",
            },
          ],
          error: null,
        })
      ),
    } as unknown as SupabaseClient;

    const res = await handleGetSubmissionStatus(
      {},
      { founderContext: makeFounderContext(client) }
    );

    expect(res.submissions).toHaveLength(1);
    expect(res.submissions[0]?.status).toBe("changes_requested");
    expect(res.submissions[0]).not.toHaveProperty("reviewed_by");
    expect(res.submissions[0]).not.toHaveProperty("flaggedForReview");
    expect(res.submissions[0]).not.toHaveProperty("flagReason");

    await expect(
      handleGetSubmissionStatus(
        { submissionId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" },
        { founderContext: makeFounderContext(client) }
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("enforces per-user rate limits across founder tools", async () => {
    setToolRateLimiters({
      submitProduct: createInMemoryRateLimiter({
        windowMs: 60_000,
        maxRequests: 1,
      }),
    });

    const client = {
      from: vi.fn(() => createQueryChain({ data: null, error: null })),
    } as unknown as SupabaseClient;
    const founder = makeFounderContext(client);

    await expect(
      handleSubmitProduct({ submissionId: SUBMISSION_ID }, { founderContext: founder })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await expect(
      handleSubmitProduct({ submissionId: SUBMISSION_ID }, { founderContext: founder })
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });
});

describe("Stage D Lifecycle: Expired Drafts & Duplicate Rules", () => {
  it("blocks duplicate when an unexpired MCP draft exists", async () => {
    const activeDraft = {
      id: SUBMISSION_ID,
      status: "draft",
      submitted_payload: makeDraftPayload(),
    };
    const client = {
      from: vi.fn(() => createQueryChain({ data: [activeDraft], error: null })),
    } as unknown as SupabaseClient;

    const match = await checkOwnPendingDuplicate(
      FOUNDER_ID,
      "nairaflow.ng",
      client
    );
    expect(match).toEqual({
      exists: true,
      submissionId: SUBMISSION_ID,
      status: "draft",
    });
  });

  it("ignores expired MCP drafts so founders can retry submission", async () => {
    const expiredMeta = createConfirmationMetadata({
      oauthClientId: CLIENT_ID_A,
      payload: makeDraftPayload(),
      nowMs: Date.now() - 20 * 60_000,
    });
    const expiredDraft = {
      id: SUBMISSION_ID,
      status: "draft",
      submitted_payload: {
        ...makeDraftPayload(),
        mcpConfirmation: expiredMeta,
      },
    };
    const client = {
      from: vi.fn(() => createQueryChain({ data: [expiredDraft], error: null })),
    } as unknown as SupabaseClient;

    const match = await checkOwnPendingDuplicate(
      FOUNDER_ID,
      "nairaflow.ng",
      client
    );
    expect(match).toEqual({ exists: false });
  });

  it("continues to block non-MCP drafts without mcpConfirmation metadata", async () => {
    const regularDraft = {
      id: SUBMISSION_ID,
      status: "draft",
      submitted_payload: {
        name: "NairaFlow",
        canonicalDomain: "nairaflow.ng",
      },
    };
    const client = {
      from: vi.fn(() => createQueryChain({ data: [regularDraft], error: null })),
    } as unknown as SupabaseClient;

    const match = await checkOwnPendingDuplicate(
      FOUNDER_ID,
      "nairaflow.ng",
      client
    );
    expect(match).toEqual({
      exists: true,
      submissionId: SUBMISSION_ID,
      status: "draft",
    });
  });

  it.each(["pending", "under_review", "changes_requested"] as const)(
    "blocks duplicate when an active %s submission exists",
    async (status) => {
      const chain = createQueryChain({
        data: [{ id: SUBMISSION_ID, status, submitted_payload: {} }],
        error: null,
      });
      const client = { from: vi.fn(() => chain) } as unknown as SupabaseClient;

      const match = await checkOwnPendingDuplicate(
        FOUNDER_ID,
        "nairaflow.ng",
        client
      );
      expect(match).toEqual({
        exists: true,
        submissionId: SUBMISSION_ID,
        status,
      });
      expect(chain.in).toHaveBeenCalledWith("status", [
        "pending",
        "under_review",
        "changes_requested",
      ]);
    }
  );

  it("does not include rejected status in active duplicate filter (eligible for resubmission)", async () => {
    const chain = createQueryChain({ data: [], error: null });
    const client = { from: vi.fn(() => chain) } as unknown as SupabaseClient;

    const match = await checkOwnPendingDuplicate(
      FOUNDER_ID,
      "nairaflow.ng",
      client
    );
    expect(match).toEqual({ exists: false });
    const calledStatuses = (chain.in as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[1] as string[];
    expect(calledStatuses).not.toContain("rejected");
  });

  it("detects an older active pending submission even when more than 20 expired drafts exist", async () => {
    const expiredMeta = createConfirmationMetadata({
      oauthClientId: CLIENT_ID_A,
      payload: makeDraftPayload(),
      nowMs: Date.now() - 20 * 60_000,
    });
    const expiredDrafts = Array.from({ length: 25 }, (_, i) => ({
      id: `expired-${i}`,
      status: "draft" as const,
      submitted_payload: {
        ...makeDraftPayload(),
        mcpConfirmation: expiredMeta,
      },
    }));
    const olderPending = {
      id: SUBMISSION_ID,
      status: "pending" as const,
      submitted_payload: { name: "NairaFlow", canonicalDomain: "nairaflow.ng" },
    };

    const client = {
      from: vi.fn(() => {
        let isNonDraftQuery = false;
        const chain: Record<string, unknown> = {};
        const self = () => chain;
        chain.select = vi.fn(self);
        chain.eq = vi.fn(self);
        chain.in = vi.fn((_col: string, statuses: string[]) => {
          isNonDraftQuery = !statuses.includes("draft");
          return chain;
        });
        chain.order = vi.fn(self);
        chain.limit = vi.fn(self);
        chain.then = (resolve: (value: unknown) => unknown) => {
          const result = isNonDraftQuery
            ? { data: [olderPending], error: null }
            : { data: expiredDrafts, error: null };
          return Promise.resolve(result).then(resolve);
        };
        return chain;
      }),
    } as unknown as SupabaseClient;

    const match = await checkOwnPendingDuplicate(
      FOUNDER_ID,
      "nairaflow.ng",
      client
    );
    expect(match).toEqual({
      exists: true,
      submissionId: SUBMISSION_ID,
      status: "pending",
    });
  });

  it("maps PostgreSQL 23505 unique violations to a clean message in createFounderSubmission and confirmDraftSubmissionForUser", async () => {
    // createFounderSubmission receiving 23505 from concurrent insert
    const insertConflictClient = {
      from: vi.fn((table: string) => {
        if (table === "profiles") {
          return createQueryChain({
            data: { account_status: "active" },
            error: null,
          });
        }
        if (table === "products") {
          return createQueryChain({ data: null, error: null });
        }
        return createQueryChain({
          data: null,
          error: {
            code: "23505",
            message:
              'duplicate key value violates unique constraint "idx_product_submissions_unique_active_domain"',
          },
        });
      }),
    } as unknown as SupabaseClient;

    const createRes = await createFounderSubmission(
      FOUNDER_ID,
      VALID_INPUT,
      insertConflictClient
    );
    expect(createRes).toEqual({
      ok: false,
      error: "You already have an active submission for this product domain.",
    });

    // confirmDraftSubmissionForUser receiving 23505 from concurrent confirmation
    const payload = makeDraftPayload();
    let selectCount = 0;
    const confirmConflictClient = {
      from: vi.fn((table: string) => {
        if (table === "profiles") {
          return createQueryChain({
            data: { account_status: "active" },
            error: null,
          });
        }
        if (table === "product_submissions") {
          const updateChain = createQueryChain({
            data: null,
            error: {
              code: "23505",
              message:
                'duplicate key value violates unique constraint "idx_product_submissions_unique_active_domain"',
            },
          });
          return {
            ...updateChain,
            select: vi.fn(() => {
              selectCount += 1;
              if (selectCount === 1) {
                return createQueryChain({
                  data: {
                    id: SUBMISSION_ID,
                    submitted_by: FOUNDER_ID,
                    status: "draft",
                    submitted_payload: payload,
                  },
                  error: null,
                });
              }
              return createQueryChain({ data: null, error: null });
            }),
            update: vi.fn(() => updateChain),
          };
        }
        return createQueryChain({ data: null, error: null });
      }),
    } as unknown as SupabaseClient;

    const confirmRes = await confirmDraftSubmissionForUser({
      userId: FOUNDER_ID,
      submissionId: SUBMISSION_ID,
      supabase: confirmConflictClient,
    });
    expect(confirmRes).toEqual({
      ok: false,
      error: "You already have an active submission for this product domain.",
    });
  });

  it("scopes duplicate checks strictly to the authenticated founder", async () => {
    const chain = createQueryChain({ data: [], error: null });
    const client = { from: vi.fn(() => chain) } as unknown as SupabaseClient;

    const match = await checkOwnPendingDuplicate(
      OTHER_FOUNDER_ID,
      "nairaflow.ng",
      client
    );
    expect(match).toEqual({ exists: false });
    expect(chain.eq).toHaveBeenCalledWith("submitted_by", OTHER_FOUNDER_ID);
  });
});
