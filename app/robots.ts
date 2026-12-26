import type { MetadataRoute } from "next";
import { buildCanonicalUrl } from "@/lib/seo";

const PUBLIC_ALLOW_PATHS = [
  "/",
  "/explore",
  "/categories",
  "/products",
  "/launches",
  "/founders",
  "/collections",
  "/blog",
  "/mcp",
  "/about",
  "/contact",
  "/guidelines",
  "/privacy",
  "/terms",
  "/cookies",
  "/llms.txt",
  "/llms-full.txt",
];

const PRIVATE_DISALLOW_PATHS = [
  "/dashboard",
  "/admin",
  "/api",
  "/auth",
  "/oauth",
  "/profile",
  "/go",
];

const AI_CRAWLER_USER_AGENTS = [
  "Googlebot",
  "Google-Extended",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "PerplexityBot",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      },
      ...AI_CRAWLER_USER_AGENTS.map((userAgent) => ({
        userAgent,
        allow: PUBLIC_ALLOW_PATHS,
        disallow: PRIVATE_DISALLOW_PATHS,
      })),
    ],
    sitemap: buildCanonicalUrl("/sitemap.xml"),
    host: buildCanonicalUrl("/").replace(/\/$/, ""),
  };
}
