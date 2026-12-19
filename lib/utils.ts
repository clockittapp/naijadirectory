import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Validates and extracts a canonical domain (e.g. "paystack.com") for duplicate detection.
 * Returns null if the URL is invalid or uses a non-http(s) protocol.
 */
export function canonicalizeProductUrl(rawUrl: string): {
  normalizedUrl: string;
  canonicalDomain: string;
} | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!hostname || !hostname.includes(".")) {
      return null;
    }
    const normalizedPath = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "");
    return {
      normalizedUrl: `${parsed.protocol}//${hostname}${normalizedPath}${parsed.search}`,
      canonicalDomain: hostname,
    };
  } catch {
    return null;
  }
}

