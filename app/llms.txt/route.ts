import { NextResponse } from "next/server";
import {
  buildCanonicalUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/seo";
import { getPublicLaunches } from "@/modules/launches/service";
import {
  fetchPublishedCatalog,
  getActiveCategories,
} from "@/modules/products/queries";

export const revalidate = 3600;

export async function GET() {
  const [categories, products, launches] = await Promise.all([
    getActiveCategories(),
    fetchPublishedCatalog(),
    getPublicLaunches(),
  ]);

  const topProducts = [...products]
    .sort((a, b) => b.vote_count - a.vote_count)
    .slice(0, 25);

  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE}. ${SITE_DESCRIPTION}`,
    "",
    "## Key Facts",
    `- Website: ${buildCanonicalUrl("/")}`,
    "- Focus: Nigerian-founded, Nigerian-built, and Nigerian-origin SaaS products, mobile apps, APIs, fintech, AI, and developer tools.",
    "- Pricing to list: Free standard product listings and launches.",
    `- Full machine-readable catalog: ${buildCanonicalUrl("/llms-full.txt")}`,
    `- MCP Server (Streamable HTTP): ${buildCanonicalUrl("/api/mcp")}`,
    `- MCP OAuth Protected Resource Metadata: ${buildCanonicalUrl("/.well-known/oauth-protected-resource")}`,
    `- XML Sitemap: ${buildCanonicalUrl("/sitemap.xml")}`,
    "",
    "## Core Pages",
    `- [Home](${buildCanonicalUrl("/")}): Featured launches, trending products, and newest Nigerian software.`,
    `- [Explore Directory](${buildCanonicalUrl("/explore")}): Search and filter Nigerian digital products by category, pricing, and platform.`,
    `- [Product Launches](${buildCanonicalUrl("/launches")}): Active and recent Nigerian product launches and community discussions.`,
    `- [Categories](${buildCanonicalUrl("/categories")}): Browse Nigerian software organized by industry and vertical.`,
    `- [Founders & Builders](${buildCanonicalUrl("/founders")}): Public profiles of Nigerian founders, engineers, and makers.`,
    `- [Curated Collections](${buildCanonicalUrl("/collections")}): Community and editor-curated product lists.`,
    `- [MCP Integration](${buildCanonicalUrl("/mcp")}): Connect AI assistants to discover and submit Nigerian digital products via Model Context Protocol.`,
    `- [About](${buildCanonicalUrl("/about")}): Mission, transparent listing model, and FAQs.`,
    `- [Eligibility & Guidelines](${buildCanonicalUrl("/guidelines")}): Nigerian connection criteria and community rules.`,
    "",
    "## Categories",
    ...categories.map(
      (cat) =>
        `- [${cat.name}](${buildCanonicalUrl(`/categories/${cat.slug}`)})${
          cat.description ? `: ${cat.description}` : ""
        }`
    ),
    "",
  ];

  if (topProducts.length > 0) {
    lines.push("## Featured & Trending Products");
    for (const product of topProducts) {
      lines.push(
        `- [${product.name}](${buildCanonicalUrl(`/products/${product.slug}`)}) (${product.category_name}): ${product.tagline} — ${product.website_url}`
      );
    }
    lines.push("");
  }

  if (launches.length > 0) {
    lines.push("## Recent Launches");
    for (const launch of launches.slice(0, 15)) {
      lines.push(
        `- [${launch.title}](${buildCanonicalUrl(`/launches/${launch.slug}`)}) for ${launch.product.name} (${launch.product.category_name})`
      );
    }
    lines.push("");
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
