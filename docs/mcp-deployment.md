# NaijaLaunches MCP — Deployment & Operations Guide

> **Production URL (current):** `https://naijalaunches.vercel.app`
> **Note:** All Vercel and Supabase dashboard steps below are **manual configuration steps requiring verification** before public launch. Live Stage F3 verification has not yet been performed.

---

## 1. Architecture Overview

The NaijaLaunches Model Context Protocol (MCP) server is hosted inside the existing Next.js 15 App Router application at **`/api/mcp`** using stateless Streamable HTTP (`WebStandardStreamableHTTPServerTransport`, `sessionIdGenerator: undefined`, `enableJsonResponse: true`).

### Exposed Tools (8 Total)

**Public Read-Only Tools (no authentication required):**
1. `get_submission_requirements` — Returns required/optional submission fields, enum values, and review rules.
2. `list_categories` — Returns active categories (capped at 100).
3. `search_products` — Searches **published** products only (max `pageSize` 24).
4. `get_product` — Returns public detail for a single **published** product + related published products.

**Founder / Submission Tools (OAuth 2.1 required except public mode of `check_duplicate_product`):**
5. `check_duplicate_product` — Public callers see published matches only; authenticated founders also see their own active pending match. Never exposes another founder's private submissions.
6. `prepare_product_submission` — Validates via `founderSubmissionSchema`, blocks active duplicates (`draft` unexpired, `pending`, `under_review`, `changes_requested`), inserts a `draft` preview, and returns a secret-free browser confirmation URL (`/dashboard/products/confirm/<id>`).
7. `submit_product` — Verifies that the founder confirmed the submission in the browser (`draft` → `pending`) with matching founder ID, OAuth `client_id`, and SHA-256 payload hash. Cannot bypass browser confirmation.
8. `get_submission_status` — Returns the authenticated founder's own submission statuses and founder-facing review notes (strips `reviewed_by` and internal moderation flags).

### Core Workflow Guarantees
- **Authentication:** Supabase Auth OAuth 2.1 Authorization Code + PKCE (`S256`).
- **Authorization & Data Isolation:** Every founder operation uses a request-scoped Bearer Supabase client (`lib/supabase/bearer.ts`) with the anon key, so PostgreSQL Row Level Security (RLS) policies remain strictly enforced.
- **Human-in-the-Loop Confirmation:** Submissions must be explicitly reviewed and confirmed in the browser (`/dashboard/products/confirm/[id]`) before transitioning from `draft` to `pending`.
- **Admin Moderation:** No MCP submission ever auto-approves or auto-publishes. All confirmed submissions enter the existing `/admin/submissions` queue for human review.

---

## 2. Environment Variables

Configure these in **Vercel → Project Settings → Environment Variables**. Never commit real values to Git and never expose `SUPABASE_SERVICE_ROLE_KEY` to MCP clients.

| Variable | Scope | Visibility | Purpose & Format |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Prod, Preview, Dev | Public | Supabase project URL (`https://<project-ref>.supabase.co`). Used for clients, OAuth issuer, and JWKS URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Prod, Preview, Dev | Public | Supabase anon key. Used by public and Bearer-scoped MCP clients (RLS enforced). |
| `SUPABASE_SERVICE_ROLE_KEY` | Prod, Preview | **Server-only secret** | Used only by existing admin moderation/audit code. **Never used by or exposed to MCP clients.** |
| `NEXT_PUBLIC_SITE_URL` | Prod, Preview | Public | Primary canonical URL (`https://naijalaunches.vercel.app`). Drives `getAppUrl()`, OAuth resource URL, Origin allowlist, and browser confirmation links. |
| `NEXT_PUBLIC_APP_URL` | Prod, Preview | Public | Secondary canonical URL fallback (`https://naijalaunches.vercel.app`). |
| `MCP_ENABLED` | Prod, Preview, Dev | Server config | Set `true` when deliberately enabling `/api/mcp`. Set `false` as an emergency kill switch (returns HTTP `503`). |
| `MCP_ALLOWED_ORIGINS` | Prod, Preview, Dev | Server config | Optional comma-separated exact browser origins (e.g., `https://mcp-inspector.example.org`). No trailing slashes; never `*`. |
| `RESEND_API_KEY` | Prod | **Server-only secret** | Transactional email dispatch after admin approval/rejection. |
| `EMAIL_FROM` | Prod | Server config | Optional sender address for Resend transactional emails. |

> Vercel automatically sets `VERCEL_PROJECT_PRODUCTION_URL` and `VERCEL_URL` (used for canonical fallback and exact-deployment Origin allowlisting). **Always redeploy after changing environment variables in Vercel.**

---

## 3. Supabase OAuth 2.1 Configuration (Manual Verification Required)

In your Supabase project dashboard (**do not assume these are already set**):

1. **Authentication → OAuth Server**
   - Enable **OAuth Server**.
   - Set **Authorization Path** to `/oauth/consent`.
   - Enable **Dynamic Client Registration** if compatible AI clients need automatic registration.
2. **Authentication → URL Configuration**
   - Set **Site URL** to `https://naijalaunches.vercel.app`.
   - Add Redirect URLs:
     - `https://naijalaunches.vercel.app/auth/callback`
     - `https://naijalaunches.vercel.app/oauth/consent`
     - (Plus `http://localhost:3000/auth/callback` for local development.)
3. **Authentication → JWT Keys**
   - Ensure asymmetric signing keys (**ES256** or **RS256**) are active so `${NEXT_PUBLIC_SUPABASE_URL}/auth/v1/.well-known/jwks.json` publishes the public key.
4. **Database Migrations**
   - Confirm migrations `0001` through `0010_unique_active_submission_domain.sql` are applied (already confirmed for `0010`).

### Token Verification Expectations (`lib/mcp/auth.ts`)
- **Issuer (`iss`):** `${NEXT_PUBLIC_SUPABASE_URL}/auth/v1`
- **JWKS:** `${issuer}/.well-known/jwks.json`
- **Algorithms:** Pinned strictly to `["ES256", "RS256"]`
- **Audience (`aud`):** Defaults to `"authenticated"`
- **OAuth Client ID:** Requires a valid UUID `client_id` claim (`requireOAuthClient: true` on `/api/mcp`) so ordinary website browser tokens cannot be used as MCP OAuth grants.
- **Scopes:** Supabase OAuth 2.1 access tokens do **not** emit a `scope` claim by default; authorization is enforced via verified `sub`, UUID `client_id`, `profiles.account_status`, and PostgreSQL RLS.

---

## 4. Vercel Configuration (Manual Verification Required)

1. Confirm Production deployment points to `https://naijalaunches.vercel.app` and includes the latest commit containing Stages A–E.
2. Verify all required environment variables from Section 2 are set under the correct environments (Production / Preview / Development).
3. **Redeploy** after any environment variable update so runtime values take effect.
4. When moving to a custom domain later, update `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_URL`, and Supabase URL Configuration (Site URL + Redirect URLs), then redeploy.

---

## 5. Vercel Firewall Rate Limiting (Manual Verification Required)

The application includes a lightweight per-isolate in-memory rate limiter (`lib/mcp/rate-limit.ts`) as a best-effort backstop (`60 req/min` IP; tool-level `30/min`, `10/hr`, `5/hr`, `60/min`). Because Vercel serverless isolates do not share memory, **the in-memory limiter is not a globally shared production rate limiter**.

Before public launch, manually configure and verify a **Vercel Firewall** rule:

- **Location:** Vercel Dashboard → Project → **Firewall** → **Configure** → **Custom Rules**
- **Match:**
  - `Request Path` starts with `/api/mcp`
  - `Request Method` equals `POST`
- **Action:** **Rate Limit** — Fixed Window, **60 requests per 60 seconds** per **IP Address** → return HTTP **`429 Too Many Requests`**

---

## 6. OAuth & MCP Client Connection Process

1. **Discovery:** Client fetches `GET https://naijalaunches.vercel.app/.well-known/oauth-protected-resource` (or receives `WWW-Authenticate: Bearer resource_metadata="..."` on an unauthenticated `401`).
2. **Authorization & PKCE:** Client discovers Supabase Auth (`${NEXT_PUBLIC_SUPABASE_URL}/auth/v1`) and initiates **Authorization Code + PKCE (`S256`)** (registering dynamically if enabled).
3. **Sign-in & Consent:** User signs in with their existing NaijaLaunches account (email/password or Google OAuth) and explicitly approves the client on `/oauth/consent`.
4. **Authorized Calls:** Client sends `Authorization: Bearer <access_token>` to `POST https://naijalaunches.vercel.app/api/mcp` to invoke founder tools.
5. **Submission Confirmation:** After `prepare_product_submission`, the founder opens `/dashboard/products/confirm/<submissionId>` in their browser and clicks **Confirm & Submit**. Only then can the submission enter the `pending` moderation queue.

---

## 7. Security & Operational Limitations

- Public tools return **published products only**.
- Founder tools require a valid OAuth-authenticated founder with `account_status !== "suspended"`.
- Founder data access is restricted by ownership checks and PostgreSQL RLS.
- MCP uses the public anon key with request-scoped Bearer tokens; the service-role key is never exposed to MCP clients.
- `submit_product` cannot bypass browser confirmation.
- Approval and publication remain strictly admin-controlled in `/admin/submissions`.
- The in-memory rate limiter is best-effort per serverless instance — **Vercel Firewall** is required for global rate limiting.
- Requests without an `Origin` header are permitted for server-to-server MCP compatibility (subject to all other security checks); untrusted browser `Origin` headers receive HTTP `403`.
- `MCP_ENABLED=false` disables `/api/mcp` and `/.well-known/oauth-protected-resource` (`503`).
- Expired MCP `draft` rows remain in `product_submissions` (no user `DELETE` RLS policy), though `checkOwnPendingDuplicate()` ignores expired drafts and migration `0010` excludes `draft` from the unique active-domain index.

---

## 8. Stage F3 Live Verification Checklist

- [ ] `GET /.well-known/oauth-protected-resource` returns valid RFC 9728 metadata (no wildcard CORS)
- [ ] `POST /api/mcp` `initialize` succeeds
- [ ] `POST /api/mcp` `tools/list` returns exactly the 8 expected tools
- [ ] Public tools (`get_submission_requirements`, `list_categories`, `search_products`, `get_product`) return published-only data
- [ ] Invalid/non-OAuth Bearer token returns HTTP `401` with `WWW-Authenticate` header
- [ ] Untrusted browser `Origin` returns HTTP `403`
- [ ] Live OAuth 2.1 Authorization Code + PKCE handshake succeeds via `/oauth/consent`
- [ ] `check_duplicate_product` works in both public and authenticated modes without leaking other founders' submissions
- [ ] `prepare_product_submission` creates a `draft` and returns a valid secret-free confirmation URL
- [ ] Browser **Confirm & Submit** atomically transitions `draft` → `pending` (replay rejected)
- [ ] `submit_product` verifies confirmed `pending` submission and rejects unconfirmed drafts
- [ ] `get_submission_status` returns caller's own submissions only with safe projected fields
- [ ] Confirmed submission appears in `/admin/submissions` moderation queue
- [ ] Vercel Firewall rule returns HTTP `429` when exceeding 60 `POST /api/mcp` req / 60s
