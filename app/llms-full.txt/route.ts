import { NextResponse } from "next/server";
import {
  buildCanonicalUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/seo";
import { getPublicFounders } from "@/modules/founders/service";
import { getPublicLaunches } from "@/modules/launches/service";
import {
  fetchPublishedCatalog,
  getActiveCategories,
} from "@/modules/products/queries";
import {
  AVAILABILITY_LABELS,
  NIGERIAN_CONNECTION_LABELS,
  PRICING_MODEL_LABELS,
} from "@/modules/products/types";

export const revalidate = 3600;

export async function GET() {
  const [categories, products, launches, founders] = await Promise.all([
    getActiveCategories(),
    fetchPublishedCatalog(),
    getPublicLaunches(),
    getPublicFounders(),
  ]);

  const lines: string[] = [
    `# ${SITE_NAME} — Full Directory Index`,
    "",
    `> ${SITE_TAGLINE}. ${SITE_DESCRIPTION}`,
    "",
    `Canonical URL: ${buildCanonicalUrl("/")}`,
    `Summary Index: ${buildCanonicalUrl("/llms.txt")}`,
    `Sitemap: ${buildCanonicalUrl("/sitemap.xml")}`,
    "",
    "## Categories",
    ...categories.map(
      (cat) =>
        `- ${cat.name} (${buildCanonicalUrl(`/categories/${cat.slug}`)})${
          cat.description ? `: ${cat.description}` : ""
        }`
    ),
    "",
    `## Published Products (${products.length})`,
    "",
  ];

  for (const product of products) {
    lines.push(`### ${product.name}`);
    lines.push(`- Directory URL: ${buildCanonicalUrl(`/products/${product.slug}`)}`);
    lines.push(`- Official Website: ${product.website_url}`);
    lines.push(`- Tagline: ${product.tagline}`);
    lines.push(`- Category: ${product.category_name}`);
    lines.push(`- Pricing: ${PRICING_MODEL_LABELS[product.pricing_model]}`);
    lines.push(`- Availability: ${AVAILABILITY_LABELS[product.availability_status]}`);
    lines.push(`- Platforms: ${product.platforms.join(", ") || "web"}`);
    lines.push(
      `- Nigerian Connection: ${
        NIGERIAN_CONNECTION_LABELS[product.nigerian_connection_type]
      } — ${product.nigerian_connection_description}`
    );
    lines.push(`- Summary: ${product.short_description}`);
    if (product.tags.length > 0) {
      lines.push(`- Tags: ${product.tags.map((t) => t.name).join(", ")}`);
    }
    lines.push("");
  }

  if (launches.length > 0) {
    lines.push(`## Launches (${launches.length})`);
    lines.push("");
    for (const launch of launches) {
      lines.push(`### ${launch.title}`);
      lines.push(`- Launch URL: ${buildCanonicalUrl(`/launches/${launch.slug}`)}`);
      lines.push(
        `- Product: ${launch.product.name} (${buildCanonicalUrl(`/products/${launch.product.slug}`)})`
      );
      lines.push(`- Category: ${launch.product.category_name}`);
      if (launch.launch_date) {
        lines.push(`- Launch Date: ${launch.launch_date}`);
      }
      lines.push(`- Description: ${launch.description}`);
      lines.push("");
    }
  }

  if (founders.length > 0) {
    lines.push(`## Founders & Builders (${founders.length})`);
    lines.push("");
    for (const founder of founders) {
      lines.push(
        `- ${founder.display_name} (@${founder.username}) — ${buildCanonicalUrl(`/founders/${founder.username}`)}${
          founder.location ? ` [${founder.location}]` : ""
        }${founder.bio ? `: ${founder.bio}` : ""}`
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
