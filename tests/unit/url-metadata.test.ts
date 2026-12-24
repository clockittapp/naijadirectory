import { describe, expect, it } from "vitest";
import {
  extractProductMetadataFromHtml,
  isPublicHttpUrl,
  isSafeRedirectUrl,
} from "@/lib/metadata/fetch-product-metadata";

describe("URL Metadata Extraction & SSRF Protection", () => {
  it("blocks localhost and private network URLs", () => {
    expect(isPublicHttpUrl("http://localhost:3000")).toBeNull();
    expect(isPublicHttpUrl("http://127.0.0.1/admin")).toBeNull();
    expect(isPublicHttpUrl("http://192.168.1.1")).toBeNull();
    expect(isPublicHttpUrl("http://10.0.0.5")).toBeNull();
    expect(isPublicHttpUrl("http://169.254.169.254/latest")).toBeNull();
    expect(isPublicHttpUrl("https://paystack.com")).toBe("https://paystack.com");
  });

  it("extracts name, descriptions, logo, category, and platforms from HTML", () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <title>KudiFlow — Automated Payroll &amp; Payments for Nigerian Teams</title>
          <meta property="og:site_name" content="KudiFlow" />
          <meta property="og:description" content="Run Naira payroll, bank transfers, and vendor payouts in minutes with our REST API." />
          <meta property="og:image" content="/og-cover.png" />
        </head>
        <body>
          <p>KudiFlow helps Nigerian startups automate monthly salaries, tax remittances, and instant bank transfers across every local bank.</p>
          <a href="https://play.google.com/store/apps/details?id=ng.kudiflow">Android</a>
        </body>
      </html>
    `;

    const meta = extractProductMetadataFromHtml(html, "https://kudiflow.ng/");

    expect(meta.name).toBe("KudiFlow");
    expect(meta.tagline).toContain("Naira payroll");
    expect(meta.shortDescription).toContain("Run Naira payroll");
    expect(meta.fullDescription).toContain("automate monthly salaries");
    expect(meta.logoUrl).toBe("https://kudiflow.ng/og-cover.png");
    expect(meta.suggestedCategorySlug).toBe("fintech");
    expect(meta.platforms).toContain("web");
    expect(meta.platforms).toContain("android");
    expect(meta.platforms).toContain("api");
  });

  it("prefers apple-touch-icon or icon link for logoUrl when available", () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <title>PayNaija</title>
          <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
          <meta property="og:image" content="/og-banner.png" />
        </head>
        <body></body>
      </html>
    `;

    const meta = extractProductMetadataFromHtml(html, "https://paynaija.ng/");
    expect(meta.logoUrl).toBe("https://paynaija.ng/icons/apple-touch-icon.png");
  });

  it("preserves www and path when validating redirect targets while blocking private hosts", () => {
    expect(isSafeRedirectUrl("https://www.getbumpa.com/")).toBe(
      "https://www.getbumpa.com/"
    );
    expect(isSafeRedirectUrl("http://127.0.0.1/callback")).toBeNull();
    expect(isSafeRedirectUrl("http://localhost:3000")).toBeNull();
  });
});
