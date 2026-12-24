import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { CopyBlock } from "@/components/mcp/copy-block";
import {
  getMcpProtectedResourceMetadataUrl,
  getMcpResourceUrl,
} from "@/lib/mcp/config";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "MCP Setup & Product Submission Guide",
  description:
    "Directions for connecting your AI assistant to the NaijaLaunches remote MCP server via OAuth 2.1 and submitting Nigerian digital products.",
  path: "/mcp",
});

const PUBLIC_TOOLS = [
  {
    name: "get_submission_requirements",
    description:
      "Returns required and optional submission fields, allowed enum values, and editorial review rules.",
  },
  {
    name: "list_categories",
    description:
      "Lists all active NaijaLaunches product categories with their IDs and slugs.",
  },
  {
    name: "search_products",
    description:
      "Searches and filters published Nigerian digital products by keyword, category, pricing, platform, availability, and sort order.",
  },
  {
    name: "get_product",
    description:
      "Retrieves public details and related listings for a published product by slug.",
  },
] as const;

const FOUNDER_TOOLS = [
  {
    name: "check_duplicate_product",
    limit: "30 req / min",
    description:
      "Checks whether a website domain is already published or has an active pending submission under your account.",
  },
  {
    name: "prepare_product_submission",
    limit: "10 req / hour",
    description:
      "Validates your submission payload, saves a draft preview, and returns a browser-only confirmation URL valid for 10 minutes.",
  },
  {
    name: "submit_product",
    limit: "5 req / hour",
    description:
      "Verifies that your browser-confirmed draft is queued as pending for editorial review.",
  },
  {
    name: "get_submission_status",
    limit: "60 req / min",
    description:
      "Checks the status and founder-facing review notes for your own submissions.",
  },
] as const;

export default async function McpGuidePage() {
  const session = await getCurrentSession();
  const mcpUrl = getMcpResourceUrl();
  const oauthMetadataUrl = getMcpProtectedResourceMetadataUrl();

  const clientConfigSnippet = JSON.stringify(
    {
      mcpServers: {
        naijalaunches: {
          type: "http",
          url: mcpUrl,
        },
      },
    },
    null,
    2
  );

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 space-y-6 focus:outline-none"
      >
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            NaijaLaunches MCP Setup &amp; Submission Guide
          </h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            Connect any MCP-compatible AI assistant to NaijaLaunches over
            Streamable HTTP to search Nigerian digital products, check
            eligibility requirements, and prepare product submissions with
            browser-verified OAuth 2.1 consent.
          </p>
        </div>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            1. Remote MCP Endpoint &amp; Discovery
          </h2>
          <p className="text-sm text-ink-muted">
            NaijaLaunches exposes a stateless remote MCP server over HTTPS
            (Streamable HTTP) with RFC 9728 OAuth 2.1 Protected Resource
            discovery. No local installation or API key is required.
          </p>
          <div className="space-y-3">
            <CopyBlock label="MCP Server URL" value={mcpUrl} />
            <CopyBlock
              label="OAuth Protected Resource Metadata"
              value={oauthMetadataUrl}
            />
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            2. Connect Your MCP Client
          </h2>
          <p className="text-sm text-ink-muted">
            Add NaijaLaunches as a remote HTTP MCP server in your assistant
            (such as Claude, Cursor, Windsurf, or VS Code):
          </p>
          <CopyBlock
            label="mcpServers configuration (JSON)"
            value={clientConfigSnippet}
            multiline
          />
          <ol className="list-decimal pl-5 space-y-2 text-sm text-ink-muted">
            <li>
              Paste the MCP Server URL or JSON configuration into your
              client&apos;s MCP settings.
            </li>
            <li>
              When prompted to authenticate, sign in to your NaijaLaunches
              account and approve the OAuth 2.1 consent screen.
            </li>
            <li>
              Ask your assistant to run{" "}
              <code className="font-mono text-xs text-ink">
                list_categories
              </code>{" "}
              or{" "}
              <code className="font-mono text-xs text-ink">
                get_submission_requirements
              </code>{" "}
              to verify the connection.
            </li>
          </ol>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            3. Submitting a Product with MCP (Step-by-Step)
          </h2>
          <p className="text-sm text-ink-muted">
            To protect founders and maintain editorial quality, MCP submissions
            follow a two-step prepare-and-confirm workflow. Read the{" "}
            <Link
              href="/guidelines"
              className="font-medium text-emerald-deep hover:underline"
            >
              Eligibility &amp; Guidelines
            </Link>{" "}
            before submitting.
          </p>
          <ol className="list-decimal pl-5 space-y-3 text-sm text-ink-muted">
            <li>
              <strong className="text-ink">
                Fetch requirements and categories:
              </strong>{" "}
              Have your assistant call{" "}
              <code className="font-mono text-xs text-ink">
                get_submission_requirements
              </code>{" "}
              and{" "}
              <code className="font-mono text-xs text-ink">
                list_categories
              </code>{" "}
              to get valid category IDs, pricing models, platforms, and Nigerian
              connection options.
            </li>
            <li>
              <strong className="text-ink">Check for duplicates:</strong> Call{" "}
              <code className="font-mono text-xs text-ink">
                check_duplicate_product
              </code>{" "}
              with your product&apos;s{" "}
              <code className="font-mono text-xs text-ink">websiteUrl</code> to
              confirm the domain is not already listed or pending.
            </li>
            <li>
              <strong className="text-ink">Prepare the draft preview:</strong>{" "}
              Have your assistant call{" "}
              <code className="font-mono text-xs text-ink">
                prepare_product_submission
              </code>{" "}
              with your product details. This saves a draft and returns a
              one-time browser confirmation link valid for{" "}
              <strong className="text-ink">10 minutes</strong>.
            </li>
            <li>
              <strong className="text-ink">Confirm in your browser:</strong>{" "}
              Open the returned confirmation URL in your browser, review the
              SHA-256-verified summary, and click confirm to queue your product
              for editorial review.
            </li>
            <li>
              <strong className="text-ink">Verify and track status:</strong>{" "}
              After confirming in the browser, your assistant can call{" "}
              <code className="font-mono text-xs text-ink">submit_product</code>{" "}
              with the{" "}
              <code className="font-mono text-xs text-ink">submissionId</code>{" "}
              or{" "}
              <code className="font-mono text-xs text-ink">
                get_submission_status
              </code>{" "}
              to track review progress.
            </li>
          </ol>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            4. Available MCP Tools
          </h2>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Public Tools (No Sign-In Required)
            </h3>
            <div className="divide-y divide-border-subtle border-y border-border-subtle">
              {PUBLIC_TOOLS.map((tool) => (
                <div key={tool.name} className="py-3 space-y-1">
                  <div className="font-mono text-xs font-semibold text-ink">
                    {tool.name}
                  </div>
                  <p className="text-sm text-ink-muted">{tool.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Authenticated Founder Tools (OAuth 2.1 Required)
            </h3>
            <div className="divide-y divide-border-subtle border-y border-border-subtle">
              {FOUNDER_TOOLS.map((tool) => (
                <div key={tool.name} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-ink">
                      {tool.name}
                    </span>
                    <span className="text-xs text-ink-muted">{tool.limit}</span>
                  </div>
                  <p className="text-sm text-ink-muted">{tool.description}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            5. Security &amp; Editorial Safeguards
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-muted">
            <li>
              <strong className="text-ink">No auto-publishing:</strong> MCP
              tools can prepare drafts and check statuses, but every submission
              still goes through NaijaLaunches editorial review.
            </li>
            <li>
              <strong className="text-ink">
                Mandatory browser confirmation:
              </strong>{" "}
              A prepared draft cannot be queued until the signed-in founder
              explicitly confirms the exact payload in their browser within 10
              minutes.
            </li>
            <li>
              <strong className="text-ink">Scoped founder access:</strong>{" "}
              Authenticated tools only return your own submissions and never
              expose another founder&apos;s private drafts or moderation notes.
            </li>
          </ul>
          <div className="pt-2 flex flex-wrap gap-4 text-sm">
            <Link
              href="/dashboard/products/new"
              className="font-semibold text-emerald-deep hover:underline"
            >
              Submit via Web Form Instead
            </Link>
            <Link
              href="/guidelines"
              className="font-medium text-ink-muted hover:text-ink transition-colors"
            >
              Read Eligibility &amp; Guidelines
            </Link>
          </div>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
