import { canonicalizeProductUrl } from "@/lib/utils";

export interface FetchedProductMetadata {
  websiteUrl: string;
  name: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  logoUrl: string | null;
  suggestedCategorySlug: string | null;
  platforms: ("web" | "android" | "ios" | "desktop" | "api" | "other")[];
  pricingModel: "free" | "freemium" | "paid" | "open_source" | "contact";
}

const MAX_HTML_BYTES = 512 * 1024;
const FETCH_TIMEOUT_MS = 7000;

const PRIVATE_HOSTNAME_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^\[?fe80:/i,
  /^\[?fc00:/i,
  /^\[?fd00:/i,
  /\.local$/i,
  /\.internal$/i,
];

/**
 * Validates that a URL is a public http(s) URL and not targeting localhost or private networks.
 */
export function isPublicHttpUrl(rawUrl: string): string | null {
  const canonical = canonicalizeProductUrl(rawUrl);
  if (!canonical) return null;

  try {
    const parsed = new URL(canonical.normalizedUrl);
    if (PRIVATE_HOSTNAME_PATTERNS.some((pattern) => pattern.test(parsed.hostname))) {
      return null;
    }
    return canonical.normalizedUrl;
  } catch {
    return null;
  }
}

/**
 * Validates a redirect target URL without stripping `www.` or trailing slashes,
 * so sites that redirect apex -> www (308/301) do not loop.
 */
export function isSafeRedirectUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || !hostname.includes(".")) {
      return null;
    }
    if (PRIVATE_HOSTNAME_PATTERNS.some((pattern) => pattern.test(hostname))) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 65535 ? String.fromCharCode(n) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " "));
}

function extractMetaContent(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:name|property)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${escaped}["']`,
      "i"
    ),
  ];

  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      const decoded = decodeHtmlEntities(match[1]);
      if (decoded) return decoded;
    }
  }
  return null;
}

function extractTitleTag(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) return null;
  const cleaned = stripTags(match[1]);
  return cleaned || null;
}

function extractIconHref(html: string): string | null {
  const patterns = [
    /<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*apple-touch-icon[^"']*["']/i,
    /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*icon[^"']*["']/i,
  ];
  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

function resolveAbsoluteUrl(candidate: string | null, baseUrl: string): string | null {
  if (!candidate) return null;
  try {
    const resolved = new URL(candidate, baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

function extractParagraphSnippets(html: string): string[] {
  const cleanedHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");

  const paragraphs: string[] = [];
  const regex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleanedHtml)) !== null && paragraphs.length < 4) {
    const text = stripTags(match[1] ?? "");
    if (text.length >= 35) {
      paragraphs.push(text);
    }
  }
  return paragraphs;
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const sliced = text.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim() + "…";
}

function inferCategorySlug(corpus: string): string | null {
  const lower = corpus.toLowerCase();
  const rules: { slug: string; keywords: string[] }[] = [
    {
      slug: "fintech",
      keywords: ["payment", "fintech", "bank", "transfer", "wallet", "payroll", "invoice", "checkout", "lending", "naira"],
    },
    {
      slug: "developer-tools",
      keywords: ["api", "sdk", "developer", "webhook", "cli", "devops", "cloud", "database", "open source", "github"],
    },
    {
      slug: "ai-automation",
      keywords: ["ai", "llm", "agent", "automation", "workflow", "chatbot", "machine learning", "copilot"],
    },
    {
      slug: "edtech",
      keywords: ["learn", "student", "school", "course", "exam", "campus", "university", "education", "tutor"],
    },
    {
      slug: "healthtech",
      keywords: ["health", "clinic", "hospital", "telemedicine", "doctor", "patient", "pharmacy", "medical"],
    },
    {
      slug: "proptech",
      keywords: ["real estate", "property", "rent", "hostel", "apartment", "housing", "landlord", "tenant"],
    },
    {
      slug: "commerce",
      keywords: ["ecommerce", "storefront", "inventory", "merchant", "shop", "retail", "delivery", "logistics", "pos"],
    },
    {
      slug: "productivity",
      keywords: ["productivity", "team", "workspace", "crm", "accounting", "hr", "task", "project", "schedule"],
    },
  ];

  let bestSlug: string | null = null;
  let bestScore = 0;

  for (const rule of rules) {
    const score = rule.keywords.reduce(
      (acc, kw) => acc + (lower.includes(kw) ? 1 : 0),
      0
    );
    if (score > bestScore) {
      bestScore = score;
      bestSlug = rule.slug;
    }
  }

  return bestSlug;
}

function inferPlatforms(
  html: string,
  corpus: string
): ("web" | "android" | "ios" | "desktop" | "api" | "other")[] {
  const lowerHtml = html.toLowerCase();
  const lowerCorpus = corpus.toLowerCase();
  const platforms: ("web" | "android" | "ios" | "desktop" | "api" | "other")[] = ["web"];

  if (lowerHtml.includes("play.google.com") || /\bandroid\b/.test(lowerCorpus)) {
    platforms.push("android");
  }
  if (lowerHtml.includes("apps.apple.com") || /\bios\b|\biphone\b/.test(lowerCorpus)) {
    platforms.push("ios");
  }
  if (/\bapi\b|\bsdk\b|\bwebhooks?\b/.test(lowerCorpus)) {
    platforms.push("api");
  }
  if (/\bmacos\b|\bwindows app\b|\bdesktop\b/.test(lowerCorpus)) {
    platforms.push("desktop");
  }

  return platforms;
}

function inferPricingModel(
  html: string,
  corpus: string
): "free" | "freemium" | "paid" | "open_source" | "contact" {
  const lower = `${corpus} ${html.slice(0, 8000)}`.toLowerCase();
  if (lower.includes("open source") || lower.includes("open-source") || lower.includes("mit license")) {
    return "open_source";
  }
  if (lower.includes("free trial") || lower.includes("freemium") || (lower.includes("free") && lower.includes("pricing"))) {
    return "freemium";
  }
  if (lower.includes("100% free") || lower.includes("completely free")) {
    return "free";
  }
  if (lower.includes("request demo") || lower.includes("contact sales")) {
    return "contact";
  }
  return "freemium";
}

function deriveNameFromUrl(websiteUrl: string): string {
  try {
    const host = new URL(websiteUrl).hostname.replace(/^www\./i, "");
    const root = host.split(".")[0] ?? "Product";
    return root.charAt(0).toUpperCase() + root.slice(1);
  } catch {
    return "Product";
  }
}

export function extractProductMetadataFromHtml(
  html: string,
  websiteUrl: string
): FetchedProductMetadata {
  const ogSiteName = extractMetaContent(html, "og:site_name");
  const ogTitle = extractMetaContent(html, "og:title");
  const titleTag = extractTitleTag(html);
  const ogDesc = extractMetaContent(html, "og:description");
  const metaDesc = extractMetaContent(html, "description");
  const twitterDesc = extractMetaContent(html, "twitter:description");

  const rawTitle = ogTitle ?? titleTag ?? "";
  const splitTitle = rawTitle.split(/\s*[|–—·:]\s*|\s+-\s+/)[0]?.trim() ?? "";

  const name = truncateText(
    ogSiteName || (splitTitle.length >= 2 && splitTitle.length <= 50 ? splitTitle : deriveNameFromUrl(websiteUrl)),
    80
  );

  const primaryDesc = ogDesc ?? metaDesc ?? twitterDesc ?? "";
  const paragraphs = extractParagraphSnippets(html);

  const rawTagline =
    (ogTitle && ogTitle.toLowerCase() !== name.toLowerCase() && ogTitle.length >= 12
      ? ogTitle
      : primaryDesc) ||
    paragraphs[0] ||
    `${name} digital product`;

  const tagline = truncateText(rawTagline, 140);

  const rawShortDesc =
    primaryDesc || paragraphs[0] || rawTagline;
  const shortDescription = truncateText(rawShortDesc, 300);

  const fullParts = [primaryDesc, ...paragraphs].filter(Boolean);
  const dedupedFull = Array.from(new Set(fullParts)).join("\n\n");
  const fullDescription = truncateText(
    dedupedFull || shortDescription,
    1200
  );

  const logoCandidate =
    extractIconHref(html) ??
    extractMetaContent(html, "og:image") ??
    "/favicon.ico";
  const logoUrl = resolveAbsoluteUrl(logoCandidate, websiteUrl);

  const corpus = `${name} ${tagline} ${shortDescription} ${fullDescription}`;

  return {
    websiteUrl,
    name,
    tagline,
    shortDescription,
    fullDescription,
    logoUrl,
    suggestedCategorySlug: inferCategorySlug(corpus),
    platforms: inferPlatforms(html, corpus),
    pricingModel: inferPricingModel(html, corpus),
  };
}

export async function fetchProductMetadataFromUrl(
  rawUrl: string
): Promise<{ ok: true; data: FetchedProductMetadata } | { ok: false; error: string }> {
  const safeUrl = isPublicHttpUrl(rawUrl);
  if (!safeUrl) {
    return {
      ok: false,
      error: "Enter a valid public http(s) website URL.",
    };
  }

  try {
    let currentUrl = isSafeRedirectUrl(rawUrl) ?? safeUrl;
    let response: Response | null = null;

    for (let hops = 0; hops < 8; hops++) {
      response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; NaijaDirectoryBot/1.0; +https://naijadirectory.ng)",
          Accept: "text/html,application/xhtml+xml",
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) break;
        const resolved = new URL(location, currentUrl).toString();
        const safeRedirect = isSafeRedirectUrl(resolved);
        if (!safeRedirect) {
          return {
            ok: false,
            error: "Redirect target is not a valid public URL.",
          };
        }
        currentUrl = safeRedirect;
        continue;
      }
      break;
    }

    if (!response) {
      return { ok: false, error: "Could not fetch website metadata." };
    }

    if (response.status >= 300 && response.status < 400) {
      return {
        ok: false,
        error:
          "Website redirected too many times. You can still fill the details manually.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        error: `Website returned status ${response.status}. You can still fill the details manually.`,
      };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      return {
        ok: false,
        error: "URL did not return an HTML webpage.",
      };
    }

    const reader = response.body?.getReader();
    let html = "";
    if (reader) {
      const decoder = new TextDecoder();
      let received = 0;
      while (received < MAX_HTML_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        html += decoder.decode(value, { stream: true });
      }
      await reader.cancel().catch(() => undefined);
    } else {
      html = (await response.text()).slice(0, MAX_HTML_BYTES);
    }

    const finalUrl = isPublicHttpUrl(response.url) ?? safeUrl;
    const data = extractProductMetadataFromHtml(html, finalUrl);

    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "Could not reach that website in time. You can still enter the details manually.",
    };
  }
}
