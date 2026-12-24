import { getAppUrl } from "@/lib/env";

export const DEFAULT_UTM_SOURCE = "naijalaunches";
export const DEFAULT_UTM_MEDIUM = "referral";
export const DEFAULT_UTM_CAMPAIGN = "product_listing";

export type TrafficCategory =
  | "organic_search"
  | "direct"
  | "social"
  | "referral"
  | "newsletter"
  | "paid"
  | "unknown";

export type DeviceCategory = "mobile" | "tablet" | "desktop" | "unknown";

export type CampaignChannelPreset =
  | "facebook"
  | "instagram"
  | "linkedin"
  | "x"
  | "reddit"
  | "whatsapp"
  | "newsletter"
  | "custom";

export interface TrackedOutboundOptions {
  productSlug?: string;
  source?: string;
  medium?: string;
  campaign?: string;
}

export interface TrafficAttribution {
  category: TrafficCategory;
  source: string;
  medium: string;
  campaign: string;
  referrer: string | null;
}

export interface CampaignPresetConfig {
  label: string;
  source: string;
  medium: string;
  defaultCampaign: string;
}

export const CAMPAIGN_PRESETS: Record<
  Exclude<CampaignChannelPreset, "custom">,
  CampaignPresetConfig
> = {
  facebook: {
    label: "Facebook",
    source: "facebook",
    medium: "social",
    defaultCampaign: "product_launch",
  },
  instagram: {
    label: "Instagram",
    source: "instagram",
    medium: "social",
    defaultCampaign: "product_launch",
  },
  linkedin: {
    label: "LinkedIn",
    source: "linkedin",
    medium: "social",
    defaultCampaign: "product_launch",
  },
  x: {
    label: "X (Twitter)",
    source: "x",
    medium: "social",
    defaultCampaign: "product_launch",
  },
  reddit: {
    label: "Reddit",
    source: "reddit",
    medium: "social",
    defaultCampaign: "product_launch",
  },
  whatsapp: {
    label: "WhatsApp",
    source: "whatsapp",
    medium: "social",
    defaultCampaign: "product_share",
  },
  newsletter: {
    label: "Newsletter",
    source: "naijalaunches",
    medium: "email",
    defaultCampaign: "weekly_newsletter",
  },
};

const BOT_PATTERNS = [
  /googlebot/i,
  /bingbot/i,
  /slurp/i,
  /duckduckbot/i,
  /baiduspider/i,
  /yandexbot/i,
  /gptbot/i,
  /oai-searchbot/i,
  /chatgpt-user/i,
  /claudebot/i,
  /claude-web/i,
  /anthropic-ai/i,
  /perplexitybot/i,
  /applebot/i,
  /meta-externalagent/i,
  /ccbot/i,
  /facebookexternalhit/i,
  /twitterbot/i,
  /linkedinbot/i,
  /slackbot/i,
  /telegrambot/i,
  /headlesschrome/i,
  /phantomjs/i,
  /puppeteer/i,
  /playwright/i,
  /curl\//i,
  /wget\//i,
  /python-requests/i,
  /node-fetch/i,
  /axios\//i,
  /uptime/i,
  /pingdom/i,
  /bot\b/i,
  /crawler/i,
  /spider/i,
];

/**
 * Normalizes a campaign token into lowercase snake_case.
 */
export function normalizeCampaignToken(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
}

/**
 * Validates that a URL is strictly HTTP or HTTPS (blocks javascript:, data:, etc.).
 */
export function isAllowedHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Builds a tracked outbound destination URL with UTM attribution.
 *
 * Precedence policy:
 * - Preserves all existing query parameters and hash fragments.
 * - If the destination URL already defines `utm_source` from another campaign,
 *   existing UTM parameters are preserved untouched (never overwritten).
 * - Otherwise appends `utm_source=naijalaunches`, `utm_medium=referral`, and
 *   `utm_campaign=<slug>_listing` (or `product_listing` if no slug is supplied).
 */
export function buildTrackedOutboundUrl(
  destinationUrl: string,
  options: TrackedOutboundOptions = {}
): string | null {
  const parsed = isAllowedHttpUrl(destinationUrl);
  if (!parsed) {
    return null;
  }

  const existingSource = parsed.searchParams.get("utm_source")?.trim();
  if (existingSource) {
    return parsed.toString();
  }

  const source = options.source?.trim() || DEFAULT_UTM_SOURCE;
  const medium = options.medium?.trim() || DEFAULT_UTM_MEDIUM;
  const slugCampaign = options.productSlug
    ? `${normalizeCampaignToken(options.productSlug)}_listing`
    : DEFAULT_UTM_CAMPAIGN;
  const campaign = options.campaign?.trim()
    ? normalizeCampaignToken(options.campaign)
    : slugCampaign || DEFAULT_UTM_CAMPAIGN;

  parsed.searchParams.set("utm_source", source);
  parsed.searchParams.set("utm_medium", medium);
  parsed.searchParams.set("utm_campaign", campaign);

  return parsed.toString();
}

/**
 * Detects known bots, search crawlers, link-preview fetchers, and headless scripts.
 */
export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || !userAgent.trim()) return false;
  return BOT_PATTERNS.some((pattern) => pattern.test(userAgent));
}

/**
 * Privacy-safe coarse device categorization from User-Agent (never stored raw).
 */
export function getDeviceCategory(
  userAgent: string | null | undefined
): DeviceCategory {
  if (!userAgent) return "unknown";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(userAgent)) {
    return "tablet";
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(userAgent)) {
    return "mobile";
  }
  return "desktop";
}

function matchHostCategory(hostname: string): {
  category: TrafficCategory;
  source: string;
  medium: string;
} | null {
  const host = hostname.toLowerCase().replace(/^www\./, "");

  if (/(^|\.)google\./.test(host)) {
    return { category: "organic_search", source: "google", medium: "organic" };
  }
  if (/(^|\.)bing\.com$/.test(host)) {
    return { category: "organic_search", source: "bing", medium: "organic" };
  }
  if (/(^|\.)duckduckgo\.com$/.test(host)) {
    return { category: "organic_search", source: "duckduckgo", medium: "organic" };
  }
  if (/(^|\.)yahoo\.com$/.test(host)) {
    return { category: "organic_search", source: "yahoo", medium: "organic" };
  }
  if (/(^|\.)facebook\.com$|(^|\.)fb\.com$|(^|\.)m\.facebook\.com$/.test(host)) {
    return { category: "social", source: "facebook", medium: "social" };
  }
  if (/(^|\.)instagram\.com$/.test(host)) {
    return { category: "social", source: "instagram", medium: "social" };
  }
  if (/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/.test(host)) {
    return { category: "social", source: "linkedin", medium: "social" };
  }
  if (/(^|\.)x\.com$|(^|\.)twitter\.com$|(^|\.)t\.co$/.test(host)) {
    return { category: "social", source: "x", medium: "social" };
  }
  if (/(^|\.)reddit\.com$|(^|\.)redd\.it$/.test(host)) {
    return { category: "social", source: "reddit", medium: "social" };
  }
  if (/(^|\.)whatsapp\.com$|(^|\.)wa\.me$/.test(host)) {
    return { category: "social", source: "whatsapp", medium: "social" };
  }

  return null;
}

/**
 * Classifies incoming traffic using UTM parameters first, then HTTP referrer,
 * and finally direct/unknown when neither is present.
 */
export function classifyTrafficSource(params: {
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  referrer?: string | null;
  currentHost?: string | null;
}): TrafficAttribution {
  const utmSource = params.utmSource?.trim().toLowerCase() || "";
  const utmMedium = params.utmMedium?.trim().toLowerCase() || "";
  const utmCampaign = params.utmCampaign?.trim().toLowerCase() || "";
  const rawReferrer = params.referrer?.trim() || null;

  // 1. Explicit UTM attribution takes precedence
  if (utmSource || utmMedium) {
    let category: TrafficCategory = "referral";
    if (/^(cpc|ppc|paid|paid_social|display|ads)$/.test(utmMedium)) {
      category = "paid";
    } else if (/^(email|newsletter|digest)$/.test(utmMedium)) {
      category = "newsletter";
    } else if (
      /^(social|social_media)$/.test(utmMedium) ||
      /^(facebook|instagram|linkedin|x|twitter|reddit|whatsapp)$/.test(utmSource)
    ) {
      category = "social";
    } else if (/^(organic|seo)$/.test(utmMedium)) {
      category = "organic_search";
    }

    return {
      category,
      source: utmSource || "unknown",
      medium: utmMedium || "unknown",
      campaign: utmCampaign || "none",
      referrer: rawReferrer,
    };
  }

  // 2. HTTP referrer classification (skip self-referrals)
  if (rawReferrer) {
    const refUrl = isAllowedHttpUrl(rawReferrer);
    if (refUrl) {
      const refHost = refUrl.hostname.toLowerCase().replace(/^www\./, "");
      const ownHost = (params.currentHost ?? "")
        .toLowerCase()
        .replace(/^www\./, "");

      if (refHost && ownHost && refHost === ownHost) {
        return {
          category: "direct",
          source: "direct",
          medium: "none",
          campaign: utmCampaign || "internal",
          referrer: null,
        };
      }

      const matched = matchHostCategory(refHost);
      if (matched) {
        return {
          ...matched,
          campaign: utmCampaign || "none",
          referrer: rawReferrer,
        };
      }

      return {
        category: "referral",
        source: refHost || "referral",
        medium: "referral",
        campaign: utmCampaign || "none",
        referrer: rawReferrer,
      };
    }
  }

  // 3. No UTM and no valid referrer -> direct/unknown
  return {
    category: "direct",
    source: "direct",
    medium: "none",
    campaign: utmCampaign || "none",
    referrer: null,
  };
}

/**
 * Generates a tracked NaijaLaunches promotional URL for a product listing
 * using the centralized NEXT_PUBLIC_SITE_URL / getAppUrl() domain.
 */
export function buildCampaignUrl(params: {
  productSlug: string;
  preset: CampaignChannelPreset;
  customSource?: string;
  customMedium?: string;
  campaign?: string;
  baseUrl?: string;
}): string {
  const base = (params.baseUrl || getAppUrl()).replace(/\/+$/, "");
  const cleanSlug = encodeURIComponent(params.productSlug.trim());
  const url = new URL(`${base}/products/${cleanSlug}`);

  if (params.preset === "custom") {
    const source = normalizeCampaignToken(params.customSource || "partner") || "partner";
    const medium = normalizeCampaignToken(params.customMedium || "referral") || "referral";
    const campaign = normalizeCampaignToken(params.campaign || "promotion") || "promotion";
    url.searchParams.set("utm_source", source);
    url.searchParams.set("utm_medium", medium);
    url.searchParams.set("utm_campaign", campaign);
  } else {
    const presetConfig = CAMPAIGN_PRESETS[params.preset];
    const campaign = params.campaign?.trim()
      ? normalizeCampaignToken(params.campaign)
      : presetConfig.defaultCampaign;
    url.searchParams.set("utm_source", presetConfig.source);
    url.searchParams.set("utm_medium", presetConfig.medium);
    url.searchParams.set("utm_campaign", campaign);
  }

  return url.toString();
}
