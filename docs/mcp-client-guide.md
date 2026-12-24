# Connecting AI Assistants to NaijaLaunches (MCP Guide)

NaijaLaunches provides a remote **Model Context Protocol (MCP)** server over **Streamable HTTP** so compatible AI assistants can discover published Nigerian digital products and help founders submit new products for editorial review.

- **MCP Endpoint:** `https://naijalaunches.vercel.app/api/mcp`
- **Transport:** Streamable HTTP (stateless, JSON response mode)
- **OAuth Protected Resource Metadata:** `https://naijalaunches.vercel.app/.well-known/oauth-protected-resource`
- **Public Info Page:** `https://naijalaunches.vercel.app/mcp`

---

## 1. Quick Start with MCP Inspector

To test the live server interactively:

```bash
npx @modelcontextprotocol/inspector
```

1. Select **Streamable HTTP** transport.
2. Enter URL: `https://naijalaunches.vercel.app/api/mcp`
3. Click **Connect**.
4. Public tools work immediately without signing in.
5. To test founder tools, complete the OAuth 2.1 sign-in prompt and approve access on `/oauth/consent`.

---

## 2. Generic Client Setup

For any MCP-compatible AI assistant that supports remote Streamable HTTP servers:

- **Server URL:** `https://naijalaunches.vercel.app/api/mcp`
- **Transport:** Streamable HTTP
- **Authentication:** OAuth 2.1 Authorization Code with PKCE (`S256`) — discovered automatically via `/.well-known/oauth-protected-resource`

> Public discovery tools require **no authentication**. Only founder submission and status tools require an authenticated NaijaLaunches account.

---

## 3. Available Tools (8 Total)

### Public Discovery Tools (No Sign-In Required)

| Tool | Purpose |
|---|---|
| `get_submission_requirements` | Returns required/optional fields, allowed enum values, and editorial review rules. |
| `list_categories` | Lists active product categories (up to 100). |
| `search_products` | Searches and filters **published** products (`q`, `category`, `pricing`, `platform`, `availability`, `sort`, `page`, `pageSize` ≤ 24). |
| `get_product` | Fetches public details for a single **published** product by `slug`, plus related published products. |

### Founder & Submission Tools

| Tool | Auth | Purpose |
|---|---|---|
| `check_duplicate_product` | Optional | Public callers see published matches only. Authenticated founders also see their own active pending match. |
| `prepare_product_submission` | **OAuth Required** | Validates fields, blocks active duplicates, creates a `draft` preview, and returns a browser confirmation URL. |
| `submit_product` | **OAuth Required** | Verifies that the founder confirmed the draft in the browser and confirms `status: "pending"`. |
| `get_submission_status` | **OAuth Required** | Lists the signed-in founder's own submission statuses and founder-facing review notes. |

---

## 4. Founder Product Submission Walkthrough

All MCP submissions require an existing NaijaLaunches account and **explicit human confirmation in the browser**. Products are **never** auto-published.

1. Ask your AI assistant to check `get_submission_requirements` and `list_categories`.
2. Ask it to check `check_duplicate_product` with your product's website URL.
3. Ask it to call `prepare_product_submission` with your product details.
4. Open the returned confirmation link (`https://naijalaunches.vercel.app/dashboard/products/confirm/<submissionId>`) while signed in to NaijaLaunches.
5. Review every field carefully and click **Confirm & Submit**.
   - The confirmation window expires after **10 minutes**.
   - If it expires, simply ask your assistant to prepare a fresh preview.
6. Optionally ask your assistant to call `submit_product` or `get_submission_status` to track review status.
7. An editor reviews your submission in `/admin/submissions` before publication.

---

## 5. Troubleshooting

| Symptom | Likely Cause & Fix |
|---|---|
| `401 Unauthorized` with `WWW-Authenticate` | Token is missing, expired, invalid, or from a regular browser session instead of OAuth 2.1. Re-authenticate through your MCP client. |
| `403 Forbidden` on browser client | Browser `Origin` is not in the allowlist. Add the exact origin to `MCP_ALLOWED_ORIGINS` (no trailing slash) and redeploy. |
| `429 Too Many Requests` | Rate limit reached (`60 req / 60s` per IP at Vercel Firewall, plus per-tool limits). Wait for `Retry-After` seconds. |
| `DUPLICATE_PENDING` | You already have an active submission (`draft` unexpired, `pending`, `under_review`, or `changes_requested`) for that domain. Wait for review or let an expired draft expire. |
| `503 Service Unavailable` | `MCP_ENABLED` is set to `false` (kill switch active). |
